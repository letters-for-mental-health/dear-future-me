import { site } from '.';

// Region-correct crisis lines as inline text. Drop it inside any <p>; it
// inherits that paragraph's styling. Numbers come from src/site/{us,india}.ts.
export function CrisisNote() {
  const { intro, lines, emergency } = site.crisis;
  return (
    <>
      {intro}
      {lines.map((line) => {
        const [before, after = ''] = line.sentence.split('{number}');
        return (
          <span key={line.tel}>
            {' '}
            {before}
            <a href={`tel:${line.tel}`} aria-label={`Call ${line.name} on ${line.display}`} className="underline underline-offset-2 whitespace-nowrap">
              <strong>{line.display}</strong>
            </a>
            {after}
          </span>
        );
      })}
      {emergency && <> {emergency}</>}
    </>
  );
}
