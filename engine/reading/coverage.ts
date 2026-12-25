import type { AtlasBook } from '../series/manifest.ts';
import type { Coverage } from './reading.ts';

export function storyCoverage(volume: AtlasBook, position: string, progress: Coverage) {
  const reviewed = new Set(progress.reviewed),
    sampled = new Set(progress.partial);
  const sections = volume.sections;
  const status = (id: string) => (reviewed.has(id) ? 'reviewed' : sampled.has(id) ? 'partial' : 'pending');
  const groups: { start: number; end: number; status: ReturnType<typeof status> }[] = [];
  for (const [index, section] of sections.entries()) {
    const last = groups.at(-1);
    if (
      last?.status === status(section.id) &&
      section.id.startsWith('chapter-') &&
      sections[last.end].id.startsWith('chapter-')
    ) {
      last.end = index;
    } else groups.push({ start: index, end: index, status: status(section.id) });
  }
  const firstGap = sections.findIndex((s) => !reviewed.has(s.id));
  const through = sections[(firstGap === -1 ? sections.length : firstGap) - 1]?.name;
  const short = through?.replace('Chapter ', 'Ch. ');
  const current = sections.findIndex((s) => s.id === position);
  const gap = current >= 0 && firstGap !== -1 && current >= firstGap;
  const partial = current >= 0 && sampled.has(position);
  const earlier = sections.slice(0, current + 1).findLast((s) => reviewed.has(s.id) || sampled.has(s.id));
  const label = partial
    ? 'Selected scenes'
    : gap
      ? earlier
        ? 'Gaps in coverage'
        : 'Maps & mentions'
      : firstGap === -1
        ? reviewed.size + '/' + sections.length + ' reviewed'
        : short
          ? 'Story to ' + short
          : 'Selected scenes';
  const warning = partial
    ? 'Only selected scenes in ' + sections[current].name + ' have been checked.'
    : !gap
      ? ''
      : !earlier
        ? 'Maps and place mentions only at this checkpoint.'
        : earlier.id === position
          ? 'Earlier sections have gaps. Sightings may be incomplete.'
          : 'Story records stop at ' + earlier.name + '. Later positions are unknown.';
  return {
    through,
    label,
    warning,
    groups: groups.map((g) => ({
      status: g.status,
      label:
        g.start === g.end
          ? sections[g.start].name
          : 'Chapters ' + sections[g.start].name.slice(8) + '–' + sections[g.end].name.slice(8),
    })),
  };
}
