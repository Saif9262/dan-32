import React from 'react';
import { X } from 'lucide-react';
import { getT } from '../i18n/translations.ts';
import type { Language } from '../types/game.ts';

interface RulesModalProps {
  language: Language;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ language, onClose }) => {
  const t = getT(language);

  const sections =
    language === 'bn'
      ? [
          {
            title: '১. কার্ড ও ডেক',
            body: 'মোট ৩২টি নম্বরযুক্ত কার্ড (১ থেকে ৩২)। ১ সবচেয়ে দুর্বল এবং ৩২ সবচেয়ে শক্তিশালী। কোনো রঙ, ট্রাম্প বা ছবিযুক্ত কার্ড নেই। ৪ জন খেলোয়াড় ৮টি করে কার্ড পান।',
          },
          {
            title: '২. প্রথম ডিলার, শাফল, কাট ও বিলি',
            body: 'নতুন খেলার শুরুতে ৪ জন খেলোয়াড় একটি করে কার্ড তোলেন; সর্বোচ্চ নম্বরধারী প্রথম ডিলার হন (সমতা হলে শুধু টাই হওয়া খেলোয়াড়রা আবার তোলেন)। প্রতি রাউন্ডে ডিলার কার্ড শাফল করেন, ডান পাশের খেলোয়াড় কার্ড কাটেন, এবং ডান দিক থেকে ১টি করে কার্ড বিলি করা হয়। প্রতি রাউন্ড শেষে ডিলার এক ঘর ডানে সরে যান।',
          },
          {
            title: '৩. বিডিং ও বিশেষ বাতিলের নিয়ম',
            body: 'প্রথম রাউন্ডে কোনো বিড থাকে না—সবাই নিজের ইচ্ছামতো যত খুশি দান তুলতে পারেন এবং প্রতিটি জয়ী দানের জন্য +১ পয়েন্ট পান। দ্বিতীয় রাউন্ড থেকে প্রত্যেকে ১ থেকে ৮-এর মধ্যে বিড ঘোষণা করেন (নিশ্চিত করার পর পরিবর্তন করা যায় না)। ৪ জনের মোট বিড ৭-এর কম হলে রাউন্ড বাতিল হয়। এ ছাড়া কারও হাতে ২১–৩২ নম্বরের কোনো কার্ড না থাকলে, কেবল সেই খেলোয়াড় চাইলে একক সিদ্ধান্তে রাউন্ড বাতিল করতে পারেন।',
          },
          {
            title: '৪. দান খেলা ও স্কোরিং',
            body: 'ডিলারের ডান পাশের খেলোয়াড় প্রথম দান শুরু করেন; পরবর্তী দানের শুরু করেন আগের দানের বিজয়ী। যে কোনো কার্ড খেলা যায়, সর্বোচ্চ নম্বরধারী দান জেতেন। বিড করা রাউন্ডে বিডের সমান বা বেশি দান জিতলে কেবল বিডের সমান পয়েন্ট যোগ হয়; কম জিতলে বিডের পুরো পয়েন্ট কাটা যায়।',
          },
          {
            title: '৫. লক্ষ্য স্কোর ও জয়',
            body: 'লক্ষ্য স্কোর ৩০ থেকে ১০০ পর্যন্ত নির্ধারণ করা যায়। লক্ষ্য স্পর্শ বা অতিক্রম করে এককভাবে প্রথম স্থানে থাকা খেলোয়াড় জয়ী হন। শীর্ষে একাধিক খেলোয়াড়ের স্কোর সমান হলে খেলা চলতে থাকে।',
          },
        ]
      : [
          {
            title: '1. The 32-Card Deck',
            body: 'DAN 32 uses exactly 32 numbered cards from 1 (weakest) to 32 (strongest). There are no suits, no trump cards, and no Jack/Queen/King/Ace. All 32 cards are dealt equally—8 cards to each of the 4 players.',
          },
          {
            title: '2. Dealer Selection, Shuffle, Cut & Deal',
            body: 'At the start of a match, each player picks one mystery card; the highest number becomes the first dealer (ties repeat only among tied players). Every round, the dealer shuffles, passes to the player on their right to cut, and deals 8 cards one by one starting from the dealer’s right. The dealer rotates one seat right after each round.',
          },
          {
            title: '3. Bidding & Cancellations',
            body: 'Round 1 has no bidding—every player tries to win as many tricks as possible (+1 point per trick won). From Round 2 onward, each player announces a bid from 1 to 8 tricks (locked once confirmed). If all 4 bids total less than 7, the round is canceled. Separately, if a player holds no card above 20 (none of 21–32), that player alone may privately choose to cancel or continue the round.',
          },
          {
            title: '4. Trick Play & Scoring',
            body: 'The player on the dealer’s right leads Trick 1; the winner of each trick leads the next. Any card may be played—the highest number wins the trick. In bidding rounds, winning at least your bid adds your bid amount (no extra points for overtricks), while winning fewer subtracts your full bid.',
          },
          {
            title: '5. Target Score & Tie-Breaker',
            body: 'Target score is configurable from 30 to 100. A player wins once they reach or exceed the target score AND hold 1st place uniquely. If 1st place is tied, the match continues until a sole leader emerges.',
          },
        ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#D4A843]/35 bg-[#0B281B] text-[#F7F3EA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D4A843]/20 px-6 py-4">
          <h2 className="font-display text-xl font-bold">{t.menu.rules}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#14402C]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto baithak-scroll p-6">
          {sections.map((sec) => (
            <div
              key={sec.title}
              className="rounded-xl border border-[#D4A843]/15 bg-[#0E3121] p-4"
            >
              <h3 className="text-sm font-bold text-[#E8C56E]">{sec.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#F7F3EA]/85">{sec.body}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-[#D4A843]/20 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] w-full rounded-xl bg-[#D4A843] text-sm font-bold text-[#0B281B]"
          >
            {t.hud.continue}
          </button>
        </div>
      </div>
    </div>
  );
};
