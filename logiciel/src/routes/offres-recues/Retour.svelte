<script lang="ts">
	// Champs cachés qui ramènent à la même livraison et à la même vue après un geste.
	let { date, vue }: { date: string | null; vue: string } = $props();
</script>

<input type="hidden" name="date" value={date ?? ''} />
<input type="hidden" name="vue" value={vue} />
