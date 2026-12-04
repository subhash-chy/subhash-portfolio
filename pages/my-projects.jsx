import { Header, Roadmap } from "../components";
import { Layout } from "../layouts";
import { my_projects_data } from "../data/my-projects/my_projects_data";

export default function MyProjects() {
  return (
    <Layout
      title="Projects — Subhash Chaudhary"
      description="The following are the projects that I have created. Feel free to check them out on my GitHub."
    >
      <Header
        title="My projects"
        paragraphs="The following are the projects that I have created. The links to those projects will be available soon. Thanks for visiting my site."
        button={{
          title: "View on GitHub",
          href: "https://github.com/subhash-chy",
          external: true,
        }}
      />

      <div className="shell py-20">
        <h2 className="sr-only">Project timeline</h2>
        <Roadmap data={my_projects_data} />
      </div>
    </Layout>
  );
}
