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
const a = (text, sources, who = '', documents = []) => ({ text, sources, unverified: false, who, documents });

export const results = {
  en: {
    applies_to: [
      p('Third-year students undergoing internship verification.', [2]),
      p('Exception: students who have not undertaken an internship must meet the placement coordinator instead.', [6]),
    ],
    summary: [
      p('The college is checking third-year students\u2019 internships.', [2]),
      p('Non-compliance may result in internal assessment marks being withheld.', [7]),
    ],
    deadlines: [
      d('5 January 2027: if you did no internship, meet the placement coordinator.', [6], '2027-01-05'),
      d('8 January 2027: give your certificate and report to your class advisor.', [3], '2027-01-08'),
    ],
    actions: [
      a('Get your internship completion certificate.', [3], 'Students who completed an internship', ['Internship completion certificate']),
      a('Write a two-page report.', [3], 'Students who completed an internship', ['Two-page report']),
      a('Ask your industry mentor to sign the report.', [4], 'Students who completed an internship', ['Signed two-page report']),
      a('Give both to your class advisor. Late submission costs Rs. 200.', [3, 5], 'Students who completed an internship', ['Internship completion certificate', 'Signed two-page report']),
    ],
    missing: [
      'Where or how to submit (office room or online portal)',
      'How and where to pay the Rs. 200 late fee',
      'Placement coordinator name, room, or meeting hours',
    ],
  },
  ta: {
    applies_to: [
      p('மூன்றாம் ஆண்டு மாணவர்கள் (இன்டர்ன்ஷிப் சரிபார்ப்பு).', [2]),
      p('விதிவிலக்கு: இன்டர்ன்ஷிப் செய்யாதவர்கள் பிளேஸ்மென்ட் ஒருங்கிணைப்பாளரைச் சந்திக்க வேண்டும்.', [6]),
    ],
    summary: [
      p('மூன்றாம் ஆண்டு மாணவர்களின் இன்டர்ன்ஷிப்பை கல்லூரி சரிபார்க்கிறது.', [2]),
      p('இதைச் செய்யாவிட்டால், உங்கள் இன்டர்னல் மதிப்பெண்கள் நிறுத்தி வைக்கப்படலாம்.', [7]),
    ],
    deadlines: [
      d('5 ஜனவரி 2027: இன்டர்ன்ஷிப் செய்யாதவர்கள் பிளேஸ்மென்ட் ஒருங்கிணைப்பாளரைச் சந்திக்க வேண்டும்.', [6], '2027-01-05'),
      d('8 ஜனவரி 2027: சான்றிதழையும் அறிக்கையையும் வகுப்பு ஆலோசகரிடம் கொடுக்க வேண்டும்.', [3], '2027-01-08'),
    ],
    actions: [
      a('இன்டர்ன்ஷிப் நிறைவுச் சான்றிதழைப் பெறுங்கள்.', [3], 'இன்டர்ன்ஷிப் செய்த மாணவர்கள்', ['இன்டர்ன்ஷிப் நிறைவுச் சான்றிதழ்']),
      a('இரண்டு பக்க அறிக்கை எழுதுங்கள்.', [3], 'இன்டர்ன்ஷிப் செய்த மாணவர்கள்', ['இரண்டு பக்க அறிக்கை']),
      a('அறிக்கையில் நிறுவன வழிகாட்டியின் கையொப்பம் பெறுங்கள்.', [4], 'இன்டர்ன்ஷிப் செய்த மாணவர்கள்', ['கையொப்பமிட்ட அறிக்கை']),
      a('இரண்டையும் வகுப்பு ஆலோசகரிடம் கொடுங்கள். தாமதமானால் Rs. 200 அபராதம்.', [3, 5], 'இன்டர்ன்ஷிப் செய்த மாணவர்கள்', ['நிறைவுச் சான்றிதழ்', 'கையொப்பமிட்ட அறிக்கை']),
    ],
    missing: [
      'ஆவணங்களை எங்கு, எப்படிச் சமர்ப்பிக்க வேண்டும் (அறை அல்லது இணையதளம்)',
      'Rs. 200 தாமதக் கட்டணத்தை எங்கு, எப்படிச் செலுத்த வேண்டும்',
      'பிளேஸ்மென்ட் ஒருங்கிணைப்பாளர் பெயர், அறை மற்றும் நேரம்',
    ],
  },
};
