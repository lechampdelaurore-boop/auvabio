import { describe, expect, it } from 'vitest';
import { finDuJourAParis } from './dates';

describe('finDuJourAParis', () => {
	it('tient compte de l’heure d’hiver et de l’heure d’été', () => {
		expect(finDuJourAParis('2026-12-07').toISOString()).toBe('2026-12-07T22:59:59.000Z');
		expect(finDuJourAParis('2026-07-14').toISOString()).toBe('2026-07-14T21:59:59.000Z');
	});
});
