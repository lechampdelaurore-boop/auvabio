// Photos du relevé (E-26, E-27 ; D-062) : prises à l'appareil photo du téléphone, compressées sur place
// (300 Ko au plus), rattachées à la ligne du relevé et au lot concerné, rangées côté coordination.
import { createHash } from 'node:crypto';
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm';
import type { Executant } from '../base/connexion';
import { auteurEnColonnes, type ContexteEcriture } from '../base/contexte';
import { tracer } from '../base/historique';
import { Introuvable, RegleNonRespectee } from '../base/objets';
import { ligneRequete, lot, photo, requete, TYPES_PHOTO } from '../base/schema';
import { aLeRole, peutVoirFerme, type Droits } from '../comptes/droits';
import { Refus } from '../comptes/erreurs';
import { lireCible } from './cibles';

export const TAILLE_MAX_PHOTO = 300 * 1024;
type TypePhoto = (typeof TYPES_PHOTO)[number];

/** Reconnaît le format par ses premiers octets : le type annoncé par l'appareil ne suffit pas. */
export function formatDe(octets: Buffer): TypePhoto | null {
	if (octets.length >= 3 && octets[0] === 0xff && octets[1] === 0xd8 && octets[2] === 0xff) {
		return 'image/jpeg';
	}
	if (octets.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
		return 'image/png';
	}
	if (
		octets.subarray(0, 4).toString('latin1') === 'RIFF' &&
		octets.subarray(8, 12).toString('latin1') === 'WEBP'
	) {
		return 'image/webp';
	}
	return null;
}

function lireBase64(contenu: string) {
	const propre = contenu.replace(/^data:image\/[a-z]+;base64,/, '').replace(/\s/g, '');
	if (!/^[A-Za-z0-9+/]+={0,2}$/.test(propre) || propre.length % 4 !== 0) {
		throw new RegleNonRespectee('photo illisible : contenu en base 64 attendu');
	}
	return Buffer.from(propre, 'base64');
}

/** Ce qu'on montre d'une photo sans ses octets. */
const fiche = {
	id: photo.id,
	ligneRequeteId: photo.ligneRequeteId,
	lotId: photo.lotId,
	typeMime: photo.typeMime,
	empreinte: photo.empreinte,
	priseLe: photo.priseLe,
	auteurType: photo.auteurType,
	auteurId: photo.auteurId
};

/** Lot d'une ligne de relevé qui désigne un lot existant ; null pour un lot non prévu ou un autre type. */
async function lotDeLaLigne(ex: Executant, cible: string) {
	try {
		const c = lireCible(cible);
		if (c.genre !== 'lot') return null;
		const [l] = await ex.select({ id: lot.id }).from(lot).where(eq(lot.numero, c.numero));
		return l?.id ?? null;
	} catch {
		return null;
	}
}

export async function ajouterPhoto(
	ex: Executant,
	contexte: ContexteEcriture,
	droits: Droits,
	demande: {
		ligneId?: string;
		lotId?: string;
		contenu: string;
		typeMime?: string;
		priseLe?: Date;
		cleAppareil?: string;
	},
	instant = new Date()
) {
	if (contexte.auteur.type === 'systeme') throw new Refus('une photo a toujours un auteur');
	const auteur = contexte.auteur;
	if (!demande.ligneId && !demande.lotId) {
		throw new RegleNonRespectee('une photo se rattache à une ligne de relevé ou à un lot');
	}
	const cle = demande.cleAppareil?.trim();
	if (cle !== undefined && cle.length < 8) {
		throw new RegleNonRespectee('« cle_appareil » : 8 caractères au moins');
	}
	if (cle) {
		const [deja] = await ex.select(fiche).from(photo).where(eq(photo.cleAppareil, cle));
		if (deja) {
			if (deja.auteurType !== auteur.type || deja.auteurId !== auteur.id) {
				throw new Refus('cette clé d’appareil appartient à une autre personne');
			}
			return { ...deja, rejouee: true };
		}
	}
	const octets = lireBase64(demande.contenu);
	if (octets.length > TAILLE_MAX_PHOTO) {
		throw new RegleNonRespectee(
			'photo trop lourde : 300 Ko au plus (le téléphone la réduit avant l’envoi)'
		);
	}
	const format = formatDe(octets);
	if (!format) throw new RegleNonRespectee('format de photo non reconnu (JPEG, PNG ou WebP)');
	if (demande.typeMime && demande.typeMime !== format) {
		throw new RegleNonRespectee(`la photo est en ${format}, pas en ${demande.typeMime}`);
	}
	const priseLe = demande.priseLe ?? instant;
	if (priseLe.getTime() > instant.getTime() + 5 * 60_000) {
		throw new RegleNonRespectee('une photo ne peut pas être prise dans le futur');
	}

	let lotId = demande.lotId ?? null;
	if (demande.ligneId) {
		const [l] = await ex
			.select({
				cible: ligneRequete.cible,
				auteurType: requete.auteurType,
				auteurId: requete.auteurId
			})
			.from(ligneRequete)
			.innerJoin(requete, eq(requete.id, ligneRequete.requeteId))
			.where(eq(ligneRequete.id, demande.ligneId));
		if (!l) throw new Introuvable('ligne de requête');
		const estAuteur = l.auteurType === auteur.type && l.auteurId === auteur.id;
		if (!estAuteur && !aLeRole(droits, 'coordination')) {
			throw new Refus(
				'seule la personne qui a saisi la ligne, ou la coordination, y joint une photo'
			);
		}
		const duLot = await lotDeLaLigne(ex, l.cible);
		if (lotId && duLot && lotId !== duLot) {
			throw new RegleNonRespectee('cette ligne porte sur un autre lot');
		}
		lotId ??= duLot;
	} else {
		if (!aLeRole(droits, 'coordination', 'batiment')) {
			throw new Refus('seuls le bâtiment et la coordination joignent une photo à un lot');
		}
		const [l] = await ex
			.select({ id: lot.id })
			.from(lot)
			.where(eq(lot.id, demande.lotId ?? ''));
		if (!l) throw new Introuvable('lot');
	}

	const empreinte = createHash('sha256').update(octets).digest('hex');
	const [cree] = await ex
		.insert(photo)
		.values({
			ligneRequeteId: demande.ligneId ?? null,
			lotId,
			typeMime: format,
			octets,
			empreinte,
			priseLe,
			cleAppareil: cle ?? null,
			...auteurEnColonnes(auteur)
		})
		.returning(fiche);
	await tracer(ex, contexte, {
		objetType: 'photo',
		objetId: cree.id,
		action: 'creation',
		apres: {
			ligne_requete_id: cree.ligneRequeteId,
			lot_id: cree.lotId,
			type_mime: format,
			octets: octets.length,
			empreinte
		}
	});
	return { ...cree, rejouee: false };
}

/** Rattache au lot les photos de la ligne qui ne l'étaient pas encore (lot non prévu validé, E-27). */
export async function rattacherPhotos(ex: Executant, ligneId: string, lotId: string) {
	await ex
		.update(photo)
		.set({ lotId })
		.where(and(eq(photo.ligneRequeteId, ligneId), isNull(photo.lotId)));
}

/** Photos d'un lot ou de lignes de requête, sans leurs octets, des plus anciennes aux plus récentes. */
export async function listerPhotos(ex: Executant, filtre: { lotId?: string; ligneIds?: string[] }) {
	const conditions = [
		filtre.lotId ? eq(photo.lotId, filtre.lotId) : undefined,
		filtre.ligneIds?.length ? inArray(photo.ligneRequeteId, filtre.ligneIds) : undefined
	].filter((c) => c !== undefined);
	if (conditions.length === 0) return [];
	return ex
		.select(fiche)
		.from(photo)
		.where(or(...conditions))
		.orderBy(asc(photo.priseLe));
}

/**
 * Une photo, avec ses octets, pour qui a le droit de la voir : les rôles communs, l'auteur, et la ferme du lot
 * (une ferme ne voit jamais la photo d'un lot d'une autre ferme, F02-R02).
 */
export async function lirePhoto(ex: Executant, droits: Droits, id: string) {
	if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Introuvable('photo');
	const [p] = await ex
		.select({
			typeMime: photo.typeMime,
			octets: photo.octets,
			empreinte: photo.empreinte,
			auteurId: photo.auteurId,
			fermeId: lot.fermeId
		})
		.from(photo)
		.leftJoin(lot, eq(lot.id, photo.lotId))
		.where(eq(photo.id, id));
	if (!p) throw new Introuvable('photo');
	const voit =
		aLeRole(droits, 'coordination', 'batiment', 'bureau', 'administration') ||
		p.auteurId === droits.utilisateurId ||
		(p.fermeId !== null && peutVoirFerme(droits, p.fermeId));
	if (!voit) throw new Introuvable('photo');
	return p;
}
