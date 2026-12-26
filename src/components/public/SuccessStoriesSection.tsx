import React, { useState } from 'react';
import { useListPublicSuccessStories } from '@workspace/api-client-react';
import { Heart, Quote, Calendar, MapPin, CheckCircle2, ChevronRight, Image as ImageIcon, ArrowLeft } from 'lucide-react';
import { useHomeLang } from '../home-v2/HomeLang';

interface SuccessStoriesProps {
  onOpenRegister: () => void;
  isFullView?: boolean;
  onBackToHome?: () => void;
  onViewAll?: () => void;
}

export const SuccessStoriesSection: React.FC<SuccessStoriesProps> = ({
  onOpenRegister,
  isFullView = false,
  onBackToHome,
  onViewAll,
}) => {
  const { lang } = useHomeLang();
  const tx = (en: string, bn: string) => (lang === 'bn' ? bn : en);
  const { data: storiesData, isLoading } = useListPublicSuccessStories(
    isFullView ? undefined : { limit: 3 },
  );
  const stories = storiesData || [];
  const SectionHeading = isFullView ? 'h1' : 'h2';

  return (
    <section
      id="stories-section"
      className={`relative overflow-hidden ${isFullView ? 'bg-white' : 'bg-[#F5F7FC] border-t border-[#E3E7F2]'} text-[#11165A] py-12 sm:py-16 transition-all duration-300 min-h-[50vh]`}
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {isFullView && onBackToHome && (
          <button onClick={onBackToHome} className="mb-6 flex items-center gap-2 text-sm font-semibold text-[#1F2687] hover:text-[#D91B2B] transition-colors active:scale-[0.97] cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> {tx('Back to Homepage', 'হোমপেজে ফিরুন')}
          </button>
        )}

        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2 sm:space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-[#D91B2B] border border-rose-200 text-[11px] sm:text-xs font-bold">
            <Heart className="w-3.5 h-3.5 fill-[#D91B2B]" />
            <span>{tx('Real Bangladeshi Matrimonial Journeys', 'বাংলাদেশি বিয়ের বাস্তব গল্প')}</span>
          </div>
          <SectionHeading className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-[#11165A] font-display tracking-tight leading-tight">
            {isFullView
              ? tx('Matrimonial Success Stories', 'সফল বিয়ের গল্পসমূহ')
              : tx('Stories of Lifelong Companionship', 'আজীবন সঙ্গের সুন্দর গল্প')}
          </SectionHeading>
          <p className="text-xs sm:text-sm text-[#555E7A] leading-relaxed px-2 sm:px-0">
            {tx(
              'Every marriage on Shadikabbo.com begins with genuine mutual respect, verified credentials, and shared life values between two honorable families.',
              'Shadikabbo.com-এর প্রতিটি বিয়ে শুরু হয় পারস্পরিক সম্মান, যাচাইকৃত তথ্য ও দুটি পরিবারের অভিন্ন মূল্যবোধের মাধ্যমে।',
            )}
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-3xl h-96 border border-[#E3E7F2] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stories.map((st) => (
              <div
                key={st.id}
                className="bg-white rounded-3xl overflow-hidden border border-[#E3E7F2] shadow-[0_8px_24px_-16px_rgba(17,22,90,0.16)] hover:shadow-[0_16px_34px_-18px_rgba(17,22,90,0.24)] hover:border-[#1F2687]/35 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-16/10 overflow-hidden bg-slate-100 flex items-center justify-center">
                    {st.imageUrl ? (
                      <img
                        src={st.imageUrl}
                        alt={st.coupleNames}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    ) : (
                       <ImageIcon className="w-10 h-10 text-slate-300" />
                    )}
                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-[#D91B2B] shadow-xs">
                      {st.successDate || 'Recently'}
                    </div>
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 font-display">
                        {st.coupleNames}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#D91B2B]" />
                          {st.location || 'Bangladesh'}
                        </span>
                      </div>
                    </div>

                    {st.quote && (
                      <div className="relative pl-6 italic text-xs text-slate-700 leading-relaxed">
                        <Quote className="w-4 h-4 text-[#D91B2B] absolute left-0 top-0 opacity-70" />
                        "{st.quote}"
                      </div>
                    )}

                    <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {st.story}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified Marriage Match by Shadikabbo.com</span>
                  </div>
                </div>
              </div>
            ))}
            {stories.length === 0 && (
               <div className="col-span-full py-12 text-center text-[#555E7A]">
                 {tx('No success stories published yet.', 'এখনও কোনো সফল গল্প প্রকাশিত হয়নি।')}
               </div>
            )}
          </div>
        )}

        <div className="mt-14 text-center">
          {!isFullView && stories.length >= 3 && onViewAll && (
            <button
              data-testid="see-all-success-stories"
              onClick={onViewAll}
              className="mb-8 px-5 py-2.5 rounded-full border border-[#1F2687]/35 bg-white text-[#1F2687] text-xs font-bold hover:bg-[#1F2687] hover:text-white transition-all duration-150 active:scale-[0.96] flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
            >
              {tx('See All Success Stories', 'সব সফল গল্প দেখুন')} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
          <p className="text-xs text-[#555E7A] mb-3">
            {tx(
              'Ready to write your own chapter with a respectful, verified partner?',
              'একজন সম্মানজনক ও যাচাইকৃত জীবনসঙ্গীর সাথে নতুন অধ্যায় শুরু করতে প্রস্তুত?',
            )}
          </p>
          <button
            onClick={onOpenRegister}
            className="px-7 py-3 rounded-xl bg-[#D91B2B] hover:bg-[#b51422] text-white text-xs font-bold shadow-lg shadow-rose-900/25 hover:shadow-xl transition-all duration-150 active:scale-[0.97] cursor-pointer"
          >
            {tx('Create Your Verified Matrimonial Biodata', 'আপনার যাচাইকৃত বায়োডাটা তৈরি করুন')}
          </button>
        </div>
      </div>
    </section>
  );
};
