import Head from "next/head";
import { useRouter } from "next/router";
import { Footer, Navbar } from "../components";
import {
  DEFAULT_OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  absoluteUrl,
} from "../lib/site";
import { toIsoString } from "../lib/date";

const MetaTags = ({ title, description, canonicalUrl, ogImage, type, keywords, publishedTime }) => (
  <Head>
    <title>{title}</title>
    <meta name="description" content={description} />
    <meta name="robots" content="follow, index" />
    <link rel="canonical" href={canonicalUrl} />

    <meta property="og:type" content={type} />
    <meta property="og:site_name" content={SITE_NAME} />
    <meta property="og:url" content={canonicalUrl} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:image" content={ogImage} />
    <meta property="og:image:alt" content={`Portrait of ${SITE_NAME}`} />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={description} />
    <meta name="twitter:image" content={ogImage} />

    {publishedTime && <meta property="article:published_time" content={publishedTime} />}
    {keywords && <meta name="keywords" content={keywords} />}
  </Head>
);

export default function Layout({
  children,
  title = SITE_TITLE,
  description = SITE_DESCRIPTION,
  image = DEFAULT_OG_IMAGE,
  type = "website",
  date,
  keywords,
}) {
  const router = useRouter();
  const path = router.asPath.split("?")[0].split("#")[0];
  const canonicalUrl = absoluteUrl(path === "/" ? "" : path);
  const ogImage = /^https?:\/\//.test(image) ? image : absoluteUrl(image);

  return (
    <>
      <MetaTags
        title={title}
        description={description}
        canonicalUrl={canonicalUrl}
        ogImage={ogImage}
        type={type}
        keywords={keywords}
        publishedTime={toIsoString(date)}
      />

      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
}
