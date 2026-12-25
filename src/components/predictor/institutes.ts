/**
 * Which state each JoSAA institute is in, and which home states each quota code covers.
 * JoSAA's rank list does not give the state, so it is set here. No imports, so scripts can run this file directly.
 * Rules: JoSAA 2026 business rules, Clause 11 (home state quota) and Clause 12 (NIT Goa, NIT Srinagar, and states and UTs without an NIT).
 * State names match states.ts.
 */
const UT_DNHDD = 'Dadra and Nagar Haveli and Daman and Diu';

const STATE_RULES: [RegExp, string][] = [
  [/Diu \(IIITVICD\)/, UT_DNHDD],
  [/Arunachal Pradesh/, 'Arunachal Pradesh'],
  [/Andhra Pradesh|Sri City|Kurnool|Tirupati/, 'Andhra Pradesh'],
  [/Silchar|Guwahati|Tezpur|Kokrajar/, 'Assam'],
  [/Patna|Bhagalpur/, 'Bihar'],
  [/Punjab Engineering College, Chandigarh/, 'Chandigarh'],
  [/Raipur|Bilaspur|Bhilai/, 'Chhattisgarh'],
  [/Technology Delhi|Nehru University, Delhi/, 'Delhi'],
  [/Technology Goa/, 'Goa'],
  [/Surat$|Vadodara|Ahmedabad|Gandhinagar/, 'Gujarat'],
  [/Kurukshetra|Sonepat|Kundli|Haryana/, 'Haryana'],
  [/Hamirpur|Himachal|Mandi$/, 'Himachal Pradesh'],
  [/Srinagar|Katra|Jammu|Kashmir/, 'Jammu and Kashmir'],
  [/Jamshedpur|Ranchi|Deoghar|Jharkhand|Dhanbad/, 'Jharkhand'],
  [/Surathkal|Dharwad|Raichur|Karnataka|Bangalore/, 'Karnataka'],
  [/Calicut|Kottayam|Palakkad/, 'Kerala'],
  [/Bhopal|Gwalior|Jabalpur|Indore|Sagar/, 'Madhya Pradesh'],
  [/Nagpur|Pune$|Maharashtra|Bombay/, 'Maharashtra'],
  [/Manipur|Imphal/i, 'Manipur'],
  [/Meghalaya|Shillong/, 'Meghalaya'],
  [/Mizoram|Aizawl/, 'Mizoram'],
  [/Nagaland|Kohima/, 'Nagaland'],
  [/Rourkela|Bhubaneswar/, 'Odisha'],
  [/Puducherry/, 'Puducherry'],
  [/Jalandhar|Sant Longowal|Punjab|Ropar/, 'Punjab'],
  [/Jaipur|Kota,|Rajasthan|Jodhpur/, 'Rajasthan'],
  [/Sikkim/, 'Sikkim'],
  [/Tiruchirappalli|Kancheepuram|Thanjavur|Salem|Madras/, 'Tamil Nadu'],
  [/Warangal|Hyderabad/, 'Telangana'],
  [/Agartala/, 'Tripura'],
  [/Allahabad|Lucknow|Bhadohi|Varanasi|Kanpur|\(UP\)/, 'Uttar Pradesh'],
  [/Uttarakhand|Haridwar|Roorkee/, 'Uttarakhand'],
  [/Durgapur|Shibpur|West Bengal|Kharagpur/, 'West Bengal'],
];

export function stateOf(inst: string): string {
  const hit = STATE_RULES.find(([re]) => re.test(inst));
  if (!hit) throw new Error(`No state set for "${inst}". Add it to src/components/predictor/institutes.ts`);
  return hit[1];
}

const NORTH_EAST = ['Arunachal Pradesh', 'Assam', 'Nagaland', 'Manipur', 'Meghalaya', 'Mizoram', 'Sikkim', 'Tripura'];

/** Quota code → home states that may use it. Institutes not named here use their own state for HS. */
export function homeQuotas(inst: string): Record<string, string[]> {
  if (/Technology Goa/.test(inst)) return { GO: ['Goa'], HS: [UT_DNHDD, 'Lakshadweep'] };
  if (/^National Institute of Technology, Srinagar/.test(inst)) return { JK: ['Jammu and Kashmir'], LA: ['Ladakh'] };
  if (/^National Institute of Technology Delhi/.test(inst)) return { HS: ['Delhi', 'Chandigarh'] };
  if (/^National Institute of Technology Puducherry/.test(inst)) return { HS: ['Puducherry', 'Andaman and Nicobar Islands'] };
  if (/^Ghani Khan Choudhary/.test(inst)) return { HS: NORTH_EAST };
  return { HS: [stateOf(inst)] };
}
