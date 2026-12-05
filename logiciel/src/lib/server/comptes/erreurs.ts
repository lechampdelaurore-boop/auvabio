/** Refus d'une action faute de droit : rien n'a changé (« refus » des scénarios). */
export class Refus extends Error {
	constructor(motif: string) {
		super(motif);
		this.name = 'Refus';
	}
}
