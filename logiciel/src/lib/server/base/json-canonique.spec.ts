import { describe, expect, it } from 'vitest';
import { empreinte, jsonCanonique } from './json-canonique';

describe('JSON canonique', () => {
	it("ne dépend pas de l'ordre des clés", () => {
		expect(jsonCanonique({ b: 1, a: { d: [2, 1], c: 'x' } })).toBe(
			'{"a":{"c":"x","d":[2,1]},"b":1}'
		);
		expect(empreinte({ b: 1, a: 2 })).toBe(empreinte({ a: 2, b: 1 }));
	});

	it('distingue deux contenus différents et ignore les champs absents', () => {
		expect(empreinte({ colis: 2 })).not.toBe(empreinte({ colis: 3 }));
		expect(jsonCanonique({ a: 1, b: undefined })).toBe('{"a":1}');
		expect(jsonCanonique(null)).toBe('null');
		expect(jsonCanonique(undefined)).toBe('null');
	});
});
