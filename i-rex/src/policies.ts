const contact = '<a href="mailto:info@ignivagroup.com">info@ignivagroup.com</a>';

export const terms = [
  ['Platform access', 'These terms apply to the I-REX website and mobile app. Use your own account, keep your login secure, and provide accurate information when contacting I-REX. You must be at least 18 to make an allocation enquiry.'],
  ['Listings and illustrations', 'Property images, sample documents, valuations, yields and allocation estimates are provided to help users explore the platform. Actual outcomes can differ. Returns, distributions, liquidity and exits are uncertain. Consult independent advisers before making a decision.'],
  ['Allocation enquiries', 'An email enquiry expresses interest only. It creates no reservation, payment obligation, partnership interest, token or title. I-REX does not collect payments through this flow. “Allotted” is a catalog status, and the deal room is closed for those listings.'],
  ['Future participation', 'Any future participation would be subject to applicable law, eligibility and verification, approved offering disclosures and separate definitive agreements. Rights in an SPV or LLP would arise from those agreements and applicable law. A platform unit count alone conveys no direct title to a property.'],
  ['Account use and support', 'Respect the confidentiality of non-public material, protect your account, and do not interfere with platform operation. Questions about these terms or a listing can be sent to ' + contact + '.'],
] as const;

export const privacy = [
  ['Google sign-in', 'I-REX uses Google and Firebase Authentication to sign users in. The app uses your account identifier, display name, email and verified account information for sign-in, account display and access controls.'],
  ['Website usage measurement', 'The I-REX website uses Google Analytics to count website opens and taps on the iPhone installation guide. I-REX does not send sign-in details with these events and disables Google signals and ad personalization for this measurement.'],
  ['Android usage measurement', 'I-REX uses Google Analytics for Firebase to count app launches and version updates. Analytics may process an app instance identifier and technical information such as app version, device model and operating system. I-REX does not send sign-in details to Analytics and disables advertising ID collection and ad personalization signals. GitHub hosts the Android download and reports an aggregate download count.'],
  ['Device storage', 'Your browser or app stores demo preferences, simulated allocations and onboarding choices on your device. Clearing site or app data removes these local records.'],
  ['Allocation enquiries', 'If you send an enquiry, your mail app sends the project name, requested amount and contact email to ' + contact + ' for follow-up. Your mail provider processes the message. Please omit identity documents and bank details.'],
  ['External services', 'Project images and news links can load from other websites. Those services may receive connection information and apply their own privacy policies. The current app flow does not request KYC documents or banking details.'],
  ['Questions and requests', 'For account or privacy questions, including requests to access, correct or delete information, contact ' + contact + '. I-REX may need to verify your identity before acting on a request.'],
] as const;
