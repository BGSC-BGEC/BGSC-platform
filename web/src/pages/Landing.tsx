import React from 'react'
import '@/styles/landing.css'
import { LandingNavbar } from '@/components/landing/LandingNavbar'
import { HeroSection } from '@/components/landing/HeroSection'
import { AboutSection } from '@/components/landing/AboutSection'
import { SectionBreak } from '@/components/landing/SectionBreak'
import { FeaturesStack } from '@/components/landing/FeaturesStack'
import { SmarterTrack } from '@/components/landing/SmarterTrack'
import { HowItWorksSection } from '@/components/landing/HowItWorksSection'
import { TrustBanner } from '@/components/landing/TrustBanner'
import { StoriesCarousel } from '@/components/landing/StoriesCarousel'
import { ResourcesCarousel } from '@/components/landing/ResourcesCarousel'
import { FaqAccordion } from '@/components/landing/FaqAccordion'
import { FinalCta } from '@/components/landing/FinalCta'
import { RevealFooter } from '@/components/landing/RevealFooter'

export const Landing: React.FC = () => {
  return (
    <div className="kl-root relative min-h-screen w-full">
      <LandingNavbar />

      <main className="relative z-10">
        <HeroSection />
        <AboutSection />
        <SectionBreak />
        <FeaturesStack />
        <SmarterTrack />
        <HowItWorksSection />
        <TrustBanner />
        <StoriesCarousel />
        <ResourcesCarousel />
        <FaqAccordion />
        <FinalCta />
      </main>

      <RevealFooter />
    </div>
  )
}

export default Landing
