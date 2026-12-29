import { Mascot } from './Mascot'

export function LoginArt() {
  return (
      <section className="login-art" aria-hidden="true">
        <Mascot id="platforms" color="aqua" pose="idle" delay={.3} size="100%" /><Mascot id="edge" color="sun" pose="wave" size="100%" /><Mascot id="rights" color="leaf" delay={.9} size="100%" />
        <Mascot id="project" color="tomato" pose="wave" delay={.5} size="100%" /><Mascot id="contact" color="bubble" delay={1.1} size="100%" /><Mascot id="deadline" color="cobalt" pose="cheer" delay={.2} size="100%" />
        <Mascot id="extra" color="grape" pose="walk" delay={.7} size="100%" /><Mascot id="finance" color="lime" delay={.1} size="100%" /><Mascot id="sponsorship" color="tangerine" pose="wave" delay={1.3} size="100%" />
      </section>
  )
}
