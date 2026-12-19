import HeroText from '@/components/home/heroText';
import OrbitFeatures from '@/components/home/orbit';
import ScrollIndicator from '@/components/home/ScrollIndicator';
import AboutMe from '@/components/home/aboutMe';
import SectionHeading from '@/components/common/section-heading';
import TechStackSection from '@/components/home/stack/techStackSection';
import BlogsSection from '@/components/home/blogs/blogs-section';
import ContactSection from '@/components/home/contact/contact';
import { getProfile } from '@/lib/resume';
import { getAboutSection } from '@/lib/about';
import { ProjectsSection } from '@/components/home/projects/projects-section';
import { CertificationsSection } from '@/components/home/certificate/certificate-section';
import { getPublishedCertifications } from '@/data/certificate';
import { getTechStackSection } from '@/lib/tech-stack';
import { getHeading } from '@/lib/section-headings';
import LightRays from '@/components/react-bit-ui/LightRays/LightRays';

export default async function Home() {
  const [
    profile,
    about,
    techStack,
    certificates,
    aboutHeading,
    stackHeading,
    projectHeading,
    blogHeading,
    certificationHeading,
    contactHeading,
  ] = await Promise.all([
    getProfile(),
    getAboutSection(),
    getTechStackSection(),
    getPublishedCertifications(),
    getHeading('about'),
    getHeading('stack'),
    getHeading('projects'),
    getHeading('blogs'),
    getHeading('certifications'),
    getHeading('contact'),
  ]);

  return (
    <main className="bg-background relative">
      {/* Hero */}
      <section
        id="home"
        className="relative isolate mx-auto flex min-h-screen max-w-7xl items-center px-2 py-24 select-none md:px-0"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-0 w-screen -translate-x-1/2 bg-[radial-gradient(ellipse_at_50%_0%,rgba(0,199,138,0.12),transparent_68%)]"
        >
          <LightRays
            className="h-full w-full"
            raysOrigin="top-center"
            raysSpeed={0.8}
            lightSpread={0.9}
            rayLength={2.2}
            glow={0.9}
            intensity={1.2}
            followMouse={false}
            opacity={0.65}
            style={{}}
          />
          
          {/* Fade the backdrop into the About section. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-48 bg-linear-to-b from-transparent to-background"
          />
        </div>

        <div className="relative z-10 grid w-full items-center gap-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:gap-12">
          {/* Left */}
          <HeroText profile={profile} />

          {/* Right */}
          <div className="flex justify-center xl:justify-end">
            <OrbitFeatures />
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2">
          <ScrollIndicator />
        </div>
      </section>

      {/* About */}
      <section id="about" aria-labelledby="about-heading" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow={aboutHeading.eyebrow}
            title={aboutHeading.title}
            description={aboutHeading.description}
            headingId="about-heading"
          />

          {about && (
            <AboutMe
              imageSrc={about.imageSrc}
              imageAlt={about.imageAlt}
              intro={about.intro}
              name={about.name}
              role={about.role}
              bio={about.bio}
            />
          )}
        </div>
      </section>

      {/* Tech */}
      <section id="stack" aria-labelledby="tech-heading" className="py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow={stackHeading.eyebrow}
            title={stackHeading.title}
            description={stackHeading.description}
            headingId="tech-heading"
          />
          <TechStackSection categories={techStack} />
        </div>
      </section>

      {/* Projects */}
      <section id="projects" aria-labelledby="projects-heading" className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading
            eyebrow={projectHeading.eyebrow}
            title={projectHeading.title}
            description={projectHeading.description}
            headingId="projects-heading"
          />
          <ProjectsSection />
        </div>
      </section>

      {/* Blogs */}
      <section id="blogs" aria-labelledby="blogs-heading" className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading
            eyebrow={blogHeading.eyebrow}
            title={blogHeading.title}
            description={blogHeading.description}
            headingId="blogs-heading"
          />
          <BlogsSection />
        </div>
      </section>

      {/* Certifications */}
      <section id="certifications" aria-labelledby="certifications-heading" className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading
            eyebrow={certificationHeading.eyebrow}
            title={certificationHeading.title}
            description={certificationHeading.description}
            headingId="certifications-heading"
          />

          <CertificationsSection certificates={certificates} />
        </div>
      </section>

      {/* Contact */}
      <section id="contact" aria-labelledby="contact-heading" className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading
            eyebrow={contactHeading.eyebrow}
            title={contactHeading.title}
            description={contactHeading.description}
            headingId="contact-heading"
          />

          <ContactSection />
        </div>
      </section>
    </main>
  );
}
