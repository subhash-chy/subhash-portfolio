import { Button, ChipIcon, Header } from "../components";
import { Layout } from "../layouts";

const tools = [
  {
    href: "https://nextjs.org/",
    width: "70",
    height: "30",
    label: "Next.js",
    iconPath: "/sprite.svg#nextjs",
  },
  {
    href: "https://react.dev",
    width: "30",
    height: "30",
    label: "React",
    iconPath: "/sprite.svg#reactjs",
  },
  {
    href: "https://tailwindcss.com/",
    width: "100",
    height: "19",
    label: "Tailwind CSS",
    iconPath: "/sprite.svg#tailwindcss",
  },
  {
    href: "https://www.markdownguide.org/",
    width: "30",
    height: "30",
    label: "Markdown",
    iconPath: "/sprite.svg#markdown",
  },
];

export default function About() {
  return (
    <Layout
      title="About — Subhash Chaudhary"
      description="I write front-end code, prototype Figma designs, write back-end code, and write blogs."
    >
      <Header
        title="About me"
        paragraphs="A dedicated front-end developer and avid blogger. With a passion for crafting seamless user experiences through code, I specialise in front-end development. Explore my insightful blogs and innovative web projects as we journey through the digital landscape together."
        button={{ title: "Read blogs", href: "/blog", highEmphasis: false }}
      />

      <div className="shell flex flex-col gap-12 py-20">
        <section aria-labelledby="more-than-a-developer" className="flex flex-col gap-5">
          <h2 id="more-than-a-developer">More than a developer</h2>
          <p className="max-w-[65ch] text-muted">
            I am a student, mainly a tech enthusiast. I like coding and writing
            blogs on various topics of programming. My main tools are Next.js and
            Tailwind CSS. Explore my skills:
          </p>

          <ul role="list" className="flex flex-wrap gap-2">
            {tools.map((tool) => (
              <li key={tool.label}>
                <ChipIcon
                  link={tool.href}
                  width={tool.width}
                  height={tool.height}
                  label={`${tool.label} website`}
                  iconPath={tool.iconPath}
                />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="my-journey" className="flex flex-col gap-5">
          <h2 id="my-journey">How my journey started</h2>
          <div className="flex max-w-[70ch] flex-col gap-3 text-muted">
            <p>
              My journey into front-end development was a deliberate shift driven
              by a pursuit of efficient creativity.
            </p>
            <p>
              Originally drawn to 3D design with Blender, I found its resource
              demands cumbersome. Switching to mobile app development using
              Flutter provided relief, yet I craved more. Enter React and Next.js,
              where I explored static site generation, server-side rendering, and
              incremental static regeneration for a refined development
              experience.
            </p>
            <p>
              If you&apos;re unfamiliar with SSG, SSR, and ISR, let&apos;s explore
              together.
            </p>
          </div>
        </section>

        <div>
          <Button
            href="https://nextjs.org/docs/app/building-your-application/rendering"
            external
          >
            Know more
          </Button>
        </div>
      </div>
    </Layout>
  );
}
