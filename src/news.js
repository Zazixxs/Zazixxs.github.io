// Original broadcasts from the resort. Each cue is short enough to read in a firefight.
const reports = [
  ['Sunny Shore News', 'Mayor vows to crack down on corruption. Half-price bribes end Friday.'],
  [
    'Legal',
    'Your anonymous complaint has been forwarded to your manager, with a lovely photo of you typing it.',
  ],
  [
    'Lucky Carrot Casino',
    'Gambling problem? Call our helpline. Guess which hand the phone is in and win double.',
  ],
  ['Local news', 'Police found a body in the lazy river. It’s already done more laps than the lifeguard.'],
  [
    'Guest services',
    'To the couple in room 604, the camera is a smoke detector. The smoke detector is a camera.',
  ],
  [
    'Human resources',
    'We investigated ourselves thoroughly. Frankly, we’re embarrassed for whoever reported us.',
  ],
  ['Sunny Shore Weather', 'The hurricane has been downgraded to a beachfront investment opportunity.'],
  ['Resort chapel', 'Getting married tonight? Book the divorce now and keep the same photographer.'],
  ['Traffic', 'A hearse has overturned on Debt Pier. Expect delays for the rest of your life.'],
  ['Shareholder update', 'Our CEO is taking a one dollar salary. The yacht is a company car.'],
  ['Classifieds', 'Single dad seeks single mum. Two incomes should cover a studio above the morgue.'],
  ['HopCorp Wellness', 'Feeling fucking empty inside? That’s room for growth.'],
  ['Resort Wi-Fi', 'Your private browsing session was a hit at the Christmas party.'],
  [
    'Hotel security',
    'The man selling fake wristbands is an impostor. Our real wristbands cost twice as much.',
  ],
  ['Local news', 'The casino has bought the rehab clinic. Guests can now earn points on the way back.'],
  ['Union update', 'The vote to unionise was unanimous. Both employees have since drowned.'],
];
const first = {
  classic: ['Human resources', 'Each vacancy you create will be advertised as a family emergency.'],
  theft: [
    'Breaking news',
    'Armed criminal caught taking home their entire salary. Police describe the sum as pathetic.',
  ],
  stand: ['Human resources', 'This is your exit interview. We’ve booked the entire building.'],
};

export function bulletin(game) {
  // Skip the opening instruction and leave long gaps for the combat audio and HUD.
  const t = game.elapsed - 4;
  if (t < 0 || t % 21 > 6) return null;
  const n = Math.floor(t / 21);
  if (!n && game.loop <= 3) return first[game.mode];
  return reports[((game.loop - 1) * 5 + n) % reports.length];
}

export function verdict(game, net) {
  if (game.mode === 'stand') {
    if (game.won) return 'You killed the entire board. Somehow, the company still wants you in at nine.';
    return [
      'Your body has been donated to science. Specifically, the ballistics department.',
      'Your emergency contact declined the charges.',
      'We found a replacement before the ambulance found the entrance.',
    ][game.wave % 3];
  }
  if (game.mode === 'theft') {
    if (game.won)
      return 'You stole your own wages. For the first time in company history, someone got paid in full.';
    if (game.carrying) return 'You clocked out holding company property. Security thanks you for the tip.';
    if (game.delivered) return 'We traced the missing payroll to your bank account. So did your landlord.';
    return 'The police found your payslip and dropped the grand theft charge.';
  }
  if (net < 0) return 'We’ve set up a payment plan. Your next of kin has already missed an instalment.';
  if (!net) return 'Congratulations. You earned exactly what we think you’re worth.';
  if (!game.deaths) return 'You didn’t die once. We’ve cancelled your life insurance for lack of use.';
  return [
    'You made a killing. Your landlord would like a word.',
    'Payroll sent the cheque to your original body. Dig carefully.',
    'We’ve put your bonus into an offshore account. The tide comes in at six.',
  ][game.loop % 3];
}
