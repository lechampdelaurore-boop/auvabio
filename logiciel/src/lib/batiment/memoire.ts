// Mémoire du téléphone (IndexedDB) : relevés et photos en attente, copie du stock attendu (E-30 ; D-063).
// Rien n'en sort tant que le serveur n'a pas répondu « reçu ».
import type { File } from './envoi';
import type { Instantane, ReleveEnAttente } from './types';

const NOM = 'cageot-batiment';
const RELEVES = 'releves';
const DIVERS = 'divers';

function ouvrir(): Promise<IDBDatabase> {
	return new Promise((ok, ko) => {
		const demande = indexedDB.open(NOM, 1);
		demande.onupgradeneeded = () => {
			demande.result.createObjectStore(RELEVES, { keyPath: 'cle' });
			demande.result.createObjectStore(DIVERS);
		};
		demande.onsuccess = () => ok(demande.result);
		demande.onerror = () => ko(demande.error ?? new Error('mémoire du téléphone indisponible'));
	});
}

async function operation<T>(
	magasin: string,
	mode: IDBTransactionMode,
	faire: (m: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
	const base = await ouvrir();
	try {
		return await new Promise<T>((ok, ko) => {
			const transaction = base.transaction(magasin, mode);
			const demande = faire(transaction.objectStore(magasin));
			// « Reçu » seulement quand l'écriture est réellement sur le téléphone.
			transaction.oncomplete = () => ok(demande.result);
			transaction.onerror = () => ko(transaction.error ?? new Error('écriture impossible'));
			transaction.onabort = () => ko(transaction.error ?? new Error('écriture annulée'));
		});
	} finally {
		base.close();
	}
}

export const fileDuTelephone: File & {
	ajouter(releve: ReleveEnAttente): Promise<void>;
} = {
	lister: () =>
		operation<ReleveEnAttente[]>(
			RELEVES,
			'readonly',
			(m) => m.getAll() as IDBRequest<ReleveEnAttente[]>
		),
	ajouter: (r) => operation(RELEVES, 'readwrite', (m) => m.add(r)).then(() => undefined),
	mettreAJour: (r) => operation(RELEVES, 'readwrite', (m) => m.put(r)).then(() => undefined),
	retirer: (cle) => operation(RELEVES, 'readwrite', (m) => m.delete(cle)).then(() => undefined)
};

export const lireInstantane = () =>
	operation<Instantane | undefined>(
		DIVERS,
		'readonly',
		(m) => m.get('instantane') as IDBRequest<Instantane | undefined>
	);
export const ecrireInstantane = (i: Instantane) =>
	operation(DIVERS, 'readwrite', (m) => m.put(i, 'instantane')).then(() => undefined);

/** Demande au navigateur de ne pas effacer cette mémoire quand le téléphone manque de place. */
export async function demanderMemoirePersistante() {
	try {
		return (await navigator.storage?.persist?.()) ?? false;
	} catch {
		return false;
	}
}
