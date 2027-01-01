import React, { useState } from 'react'

const FAQS = [
  {
    q: 'What is BITS Play?',
    a: [
      'BITS Play is the official app for BITS Goa Sports Community (BGSC) and BGEC. Event sign-ups, tournament brackets, live player auctions, challenges, points, announcements, and galleries all live in one place.',
      'Instead of chasing updates across WhatsApp groups and spreadsheets, everything stays synced directly on your profile.',
    ],
  },
  {
    q: 'Which sports and esports are included?',
    a: [
      'Campus sports like football, basketball, cricket, badminton, and table tennis — alongside BGEC esports titles including Valorant, Counter-Strike, Tekken, and Minecraft.',
    ],
  },
  {
    q: 'How do solo and team registrations work?',
    a: [
      'Open any live event in the app and fill out the registration form. For team events, one captain creates the squad and shares the team code so teammates can join directly inside the app.',
    ],
  },
  {
    q: 'How do live player auctions and bidding work?',
    a: [
      'When an auction goes live, you can watch the active player lot queue, monitor team purses, and track your own bids and won lots in real time from the My Bids tab.',
    ],
  },
  {
    q: 'How do challenges and campus points work?',
    a: [
      'Every completed challenge, verified attendance check-in, and tournament result credits points to your account ledger and updates the season leaderboard automatically.',
      'Submit proof directly inside the app for sports, esports, fitness, or campus dev challenges — organizers verify submissions and award points plus Hall of Fame honours.',
    ],
  },
  {
    q: 'Where can I check announcements or report an issue?',
    a: [
      'Pinned notices, event photos, and notifications sit right in the main drawer. If something goes wrong with a registration, bracket, or account, submit a ticket under Feedback & Support and track replies in My Tickets.',
    ],
  },
  {
    q: 'I am an organizer. How do I open the admin console?',
    a: [
      'Coordinators, core members, and founders can sign in through the Admin link in the top bar or footer. Access is managed by the founding committee.',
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
                className={`relative w-full overflow-hidden transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isOpen ? 'bg-[#ea580c]' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className={`relative z-10 w-full flex items-center justify-between gap-4 py-6 lg:py-[2vw] px-4 sm:px-6 lg:px-[2.4vw] text-left cursor-pointer border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 transition-colors duration-300 ${
                    isOpen ? 'text-white' : 'text-black'
                  }`}
                >
                  <span className="kl-heading text-lg sm:text-xl min-[1026px]:text-[1.65vw] font-medium tracking-[-0.015em]">
                    {item.q}
                  </span>

                  {/* Smooth animated + / − icon */}
                  <span
                    aria-hidden="true"
                    className={`relative w-9 h-9 lg:w-[2.6vw] lg:h-[2.6vw] rounded-full flex items-center justify-center shrink-0 transition-colors duration-300 ${
                      isOpen
                        ? 'bg-white text-[#ea580c]'
                        : 'bg-[#ea580c] text-white'
                    }`}
                  >
                    <span className="absolute w-3.5 lg:w-[1vw] h-[2px] rounded-full bg-current" />
                    <span
                      className={`absolute w-[2px] h-3.5 lg:h-[1vw] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? 'scale-y-0 rotate-90' : 'scale-y-100 rotate-0'
                      }`}
                    />
                  </span>
                </button>

                {/* Smooth CSS Grid height + opacity expand/collapse */}
                <div
                  className={`grid transition-[grid-template-rows] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div
                      className={`px-4 sm:px-6 lg:px-[2.4vw] pb-6 lg:pb-[2.2vw] space-y-3 text-white/90 text-sm sm:text-base min-[1026px]:text-[1.25vw] leading-[1.6] max-w-[900px] min-[1026px]:w-[70%] transition-[opacity,transform] duration-300 ease-out ${
                        isOpen ? 'opacity-100 translate-y-0 delay-75' : 'opacity-0 -translate-y-1'
                      }`}
                    >
                      {item.a.map((para) => (
                        <p key={para}>{para}</p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
