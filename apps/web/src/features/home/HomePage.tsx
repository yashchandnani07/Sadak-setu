import { Architecture } from './Architecture';
import { Compare } from './Compare';
import { DemoVideo } from './DemoVideo';
import { Finish } from './Finish';
import { Footer } from './Footer';
import { Hero } from './Hero';
import { WhyItMatters } from './WhyItMatters';

export default function HomePage() {
  return (
    <div className="home">
      <main>
        <Hero />
        <DemoVideo />
        <Architecture />
        <WhyItMatters />
        <Compare />
        <Finish />
      </main>
      <Footer />
    </div>
  );
}
