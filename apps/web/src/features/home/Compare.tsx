import './why.css';

/**
 * What each option is publicly described as doing, checked December 2026.
 * 'no' means its public description does not mention it. `building` is ours: change it to 'yes' when issue #4 merges.
 */
type Mark = 'yes' | 'no' | 'building';
interface Option { name: string; how: string; source?: string; marks: [Mark, Mark, Mark, Mark]; gap: string }

const QUESTIONS = ['Sees it', 'Feels it', 'Just a phone', 'Nobody has to report'] as const;

const OPTIONS: Option[] = [
  {
    name: 'PMC Road Mitra', how: 'Citizens send photos', marks: ['yes', 'no', 'yes', 'no'],
    source: 'https://www.punekarnews.in/pmcs-road-mitra-app-down-for-4-months-pune-citizens-left-without-pothole-complaint-platform/',
    gap: 'Someone must stop and complain. Ours reports while the bus simply drives.',
  },
  {
    name: 'NHAI survey vehicles', how: '3D laser vans', marks: ['yes', 'no', 'no', 'yes'],
    source: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2181572',
    gap: 'Very precise, but for highways and every six months. Ours can check a city road on every trip.',
  },
  {
    name: 'RoadMetrics', how: 'Windshield camera and AI', marks: ['yes', 'no', 'yes', 'yes'],
    source: 'https://frontiertech.niti.gov.in/story/ai-driven-road-management-enhancing-indias-infrastructure-with-roadmetrics/',
    gap: 'Proven in Chennai, by camera. Ours also needs the jolt before it confirms.',
  },
  {
    name: 'RoadBounce', how: 'Phone vibration', marks: ['no', 'yes', 'yes', 'yes'],
    source: 'https://www.indiablooms.com/life/smart-roads-how-roadbounce-can-fix-roads-and-save-lives/details',
    gap: 'Made in Pune, by vibration. Ours adds a camera, to tell a pothole from any other bump.',
  },
  {
    name: 'Gaurav Sen’s dashcam', how: 'Dashcam, GPS unit, accelerometer', marks: ['yes', 'yes', 'no', 'yes'],
    source: 'https://www.businesstoday.in/technology/artificial-intelligence/story/no-hiding-behind-potholes-bengaluru-engineers-ai-app-tracks-road-damage-names-contractors-549536-2026-08-17',
    gap: 'The closest to ours. It needs three devices and sends its data to an outside AI. Ours is one phone, and photos never leave it.',
  },
  {
    name: 'SadakSetu', how: 'One phone on a bus', marks: ['building', 'yes', 'yes', 'yes'],
    gap: 'Two senses, one phone, and a list of which road to fix first.',
  },
];

const SAY: Record<Mark, string> = { yes: 'Yes', no: 'No', building: 'Being built' };

export function Compare() {
  return (
    <section className="compare" id="compare" aria-labelledby="compare-title">
      <h2 id="compare-title">Others find potholes.<br /> We put it all in one phone.</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">What exists</th>
            {QUESTIONS.map((q) => <th key={q} scope="col" className="mark-col">{q}</th>)}
            <th scope="col">Where we differ</th>
          </tr>
        </thead>
        <tbody>
          {OPTIONS.map((option) => (
            <tr key={option.name} className={option.source ? undefined : 'ours'}>
              <th scope="row">
                {option.source ? <a href={option.source}>{option.name}</a> : option.name}
                <small>{option.how}</small>
              </th>
              {option.marks.map((mark, i) => (
                <td key={QUESTIONS[i]} className="mark-col" data-q={QUESTIONS[i]}>
                  <svg className={`mark mark-${mark}`} viewBox="0 0 34 34" role="img" aria-label={SAY[mark]}>
                    {mark === 'no' ? <path d="M10 17h14" /> : <><circle cx="17" cy="17" r="15" /><path d="M10 17.5l5 5.5 9.5-11" /></>}
                  </svg>
                </td>
              ))}
              <td className="gap">{option.gap}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="compare-note">
        Based on public descriptions, December 2026. Each name links to its source. A dash means the source does not describe it.
        The dashed tick is our camera model, which is still being built.
      </p>
    </section>
  );
}
