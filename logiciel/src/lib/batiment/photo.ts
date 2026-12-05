// Photo prise à l'appareil photo, réduite sur le téléphone avant d'être gardée (300 Ko au plus, E-26 ; D-062).

export const TAILLE_MAX = 300 * 1024;

function versBlob(canevas: HTMLCanvasElement, qualite: number): Promise<Blob> {
	return new Promise((ok, ko) =>
		canevas.toBlob((b) => (b ? ok(b) : ko(new Error('photo illisible'))), 'image/jpeg', qualite)
	);
}

async function enBase64(blob: Blob) {
	const octets = new Uint8Array(await blob.arrayBuffer());
	let binaire = '';
	for (let i = 0; i < octets.length; i += 0x8000) {
		binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
	}
	return btoa(binaire);
}

/** JPEG d'au plus 1 600 px de côté et 300 Ko, en base 64. */
export async function reduirePhoto(fichier: Blob): Promise<string> {
	const image = await createImageBitmap(fichier);
	let cote = 1600;
	for (let essai = 0; essai < 8; essai++) {
		const echelle = Math.min(1, cote / Math.max(image.width, image.height));
		const canevas = document.createElement('canvas');
		canevas.width = Math.max(1, Math.round(image.width * echelle));
		canevas.height = Math.max(1, Math.round(image.height * echelle));
		canevas.getContext('2d')?.drawImage(image, 0, 0, canevas.width, canevas.height);
		for (const qualite of [0.8, 0.65, 0.5]) {
			const blob = await versBlob(canevas, qualite);
			if (blob.size <= TAILLE_MAX) {
				image.close();
				return enBase64(blob);
			}
		}
		cote = Math.round(cote * 0.7);
	}
	image.close();
	throw new Error('photo trop lourde, même réduite');
}
