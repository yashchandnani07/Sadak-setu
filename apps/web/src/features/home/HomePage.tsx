import { Architecture } from './Architecture';
import { DemoVideo } from './DemoVideo';
import { Finish } from './Finish';
import { Hero } from './Hero';

export default function HomePage() {
  return (
    <main className="home">
      <Hero />
      <DemoVideo />
      <Architecture />
      <Finish />
    </main>
  );
}
