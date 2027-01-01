import React, { useState } from 'react'
import { Plus, Minus } from 'lucide-react'

const FAQS = [
  {
    q: 'What is the BGSC app for?',
    a: [
      'It is the official mobile app for BITS Goa Sports Community (BGSC) and BGEC — combining event registrations, tournament brackets, live player auctions, challenges, points, and media galleries in one place.',
      'Instead of tracking fixtures and results across chat groups, everything updates live inside your profile.',
    ],
  },
  {
    q: 'How do I join a team event?',
    a: [
      'Open the event inside the app, complete the registration form, and either create a new team or join an existing one using the team code shared by your captain.',
    ],
  },
  {
    q: 'Can I link Strava for challenges?',
    a: [
      'Yes. Connect your Strava account from the Challenges section to automatically verify eligible runs and activities for reward points.',
    ],
  },
  {
    q: 'Where do I track my points and bids?',
    a: [
      'Your profile includes a full points history ledger, and every live auction has a My Bids view so you can monitor active bids and winning lots.',
    ],
  },
  {
    q: 'I am an organizer. Where is the admin console?',
    a: [
      'Authorized founders, core members, and coordinators can sign in directly through the Admin Console link in the footer below.',
    ],
  },
]

export const FaqAccordion: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section
      id="faq"
      className="relative z-10 w-full bg-white py-20 lg:py-[7vw] px-[7%] lg:px-[5vw]"
    >
      <div className="max-w-[1600px] mx-auto">
        <h2 className="text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[3.8vw] font-normal leading-[1.06] tracking-[-0.02em] text-black mb-10 lg:mb-[4vw]">
          Frequently Asked Questions
        </h2>

        <div className="border-t border-b border-black divide-y divide-black">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={item.q}
                className={`relative w-full overflow-hidden transition-colors duration-300 ${
                  isOpen ? 'bg-[#ea580c]' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className={`relative z-10 w-full flex items-center justify-between gap-4 py-6 lg:py-[2vw] px-4 sm:px-6 lg:px-[2.4vw] text-left cursor-pointer border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 transition-colors duration-200 ${
                    isOpen ? 'text-white' : 'text-black'
                  }`}
                >
                  <span className="kl-heading text-lg sm:text-xl min-[1026px]:text-[1.65vw] font-medium tracking-[-0.015em]">
                    {item.q}
                  </span>

                  <span
                    className={`w-9 h-9 lg:w-[2.6vw] lg:h-[2.6vw] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isOpen
                        ? 'bg-white text-[#ea580c]'
                        : 'bg-[#ea580c] text-white'
                    }`}
                  >
                    {isOpen ? (
                      <Minus className="w-4 h-4 lg:w-[1.2vw] lg:h-[1.2vw]" />
                    ) : (
                      <Plus className="w-4 h-4 lg:w-[1.2vw] lg:h-[1.2vw]" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="relative z-10 px-4 sm:px-6 lg:px-[2.4vw] pb-6 lg:pb-[2.2vw] space-y-3 text-white/90 text-sm sm:text-base min-[1026px]:text-[1.25vw] leading-[1.6] max-w-[900px] min-[1026px]:w-[70%]">
                    {item.a.map((para) => (
                      <p key={para}>{para}</p>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
