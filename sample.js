// A made-up notice with a hand-written result, so visitors can try the app without waiting.
export const text = `CIRCULAR No. 14/2026
All third-year students are hereby informed that the internship verification process for the even semester shall commence shortly.
Students are required to submit the internship completion certificate along with a two-page report to their respective class advisors on or before 8 January 2027.
The report shall be signed by the industry mentor prior to submission.
Submissions received after the stipulated date will attract a late fee of Rs. 200.
Students who have not undertaken an internship must meet the placement coordinator by 5 January 2027.
Non-compliance may result in the withholding of internal assessment marks.`;

const p = (text, sources) => ({ text, sources, unverified: false });
const d = (text, sources, date) => ({ text, sources, unverified: false, date });
export const results = {
  en: {
    summary: [p('The college is checking third-year students\u2019 internships.', [2]), p('If you do not follow this, your internal marks may be held back.', [7])],
    deadlines: [
      d('5 January 2027: if you did no internship, meet the placement coordinator.', [6], '2027-01-05'),
      d('8 January 2027: give your certificate and report to your class advisor.', [3], '2027-01-08'),
    ],
    actions: [p('Get your internship completion certificate.', [3]), p('Write a two-page report.', [3]), p('Ask your industry mentor to sign the report.', [4]), p('Give both to your class advisor. Late submission costs Rs. 200.', [3, 5])],
  },
  ta: {
    summary: [p('மூன்றாம் ஆண்டு மாணவர்களின் இன்டர்ன்ஷிப்பை கல்லூரி சரிபார்க்கிறது.', [2]), p('இதைச் செய்யாவிட்டால், உங்கள் இன்டர்னல் மதிப்பெண்கள் நிறுத்தி வைக்கப்படலாம்.', [7])],
    deadlines: [
      d('5 ஜனவரி 2027: இன்டர்ன்ஷிப் செய்யாதவர்கள் பிளேஸ்மென்ட் ஒருங்கிணைப்பாளரைச் சந்திக்க வேண்டும்.', [6], '2027-01-05'),
      d('8 ஜனவரி 2027: சான்றிதழையும் அறிக்கையையும் வகுப்பு ஆலோசகரிடம் கொடுக்க வேண்டும்.', [3], '2027-01-08'),
    ],
    actions: [p('இன்டர்ன்ஷிப் நிறைவுச் சான்றிதழைப் பெறுங்கள்.', [3]), p('இரண்டு பக்க அறிக்கை எழுதுங்கள்.', [3]), p('அறிக்கையில் நிறுவன வழிகாட்டியின் கையொப்பம் பெறுங்கள்.', [4]), p('இரண்டையும் வகுப்பு ஆலோசகரிடம் கொடுங்கள். தாமதமானால் Rs. 200 அபராதம்.', [3, 5])],
  },
};
