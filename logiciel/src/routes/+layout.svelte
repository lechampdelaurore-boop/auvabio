<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="theme-color" content="#0b694d" />
</svelte:head>

<header class="barre">
	<span class="nom">Le Cageot</span>
</header>

<main>
	{@render children()}
</main>
