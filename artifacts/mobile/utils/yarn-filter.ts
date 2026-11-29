export const YARN_WEIGHT_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Lace', value: 'Lace' },
  { label: 'Fingering', value: 'Fingering' },
  { label: 'DK', value: 'DK' },
  { label: 'Worsted', value: 'Worsted' },
  { label: 'Bulky', value: 'Bulky' },
  { label: 'Other', value: 'Other' },
] as const;

interface SearchableYarn {
  brand: string;
  name: string;
  colourway: string;
  weight: string;
}

export function filterYarns<T extends SearchableYarn>(
  yarns: readonly T[],
  search: string,
  selectedWeight: string,
): T[] {
  const query = search.trim().toLowerCase();

  return yarns.filter((yarn) => {
    const matchesWeight = selectedWeight === 'all' || yarn.weight === selectedWeight;
    const matchesSearch =
      query.length === 0 ||
      [yarn.name, yarn.brand, yarn.colourway].some((value) =>
        value.toLowerCase().includes(query),
      );

    return matchesWeight && matchesSearch;
  });
}
