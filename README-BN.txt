SHADIKABBO UI - Google AI Studio-র জন্য
=======================================

এতে শুধু সাইটের ডিজাইন (UI) আছে, নকল ডাটা দিয়ে চলে। আসল ডাটাবেজ, গ্রাহকের তথ্য,
পাসওয়ার্ড বা পেমেন্টের কোনো কিছু এতে নেই। এখানে যা-ই করুন, লাইভ সাইট বদলাবে না।

ধাপ ১ - GitHub-এ রাখুন
AI Studio-র Build-এ পুরোনো প্রজেক্ট আনার অফিসিয়াল পথ হলো GitHub।
  ১. এই shadikabbo-ui ফোল্ডারটা খুলুন (zip লাগবে না)।
  ২. github.com-এ লগইন করে New repository খুলুন। নাম: shadikabbo-ui, Private রাখুন।
  ৩. "uploading an existing file" চাপুন। GitHub একবারে ১০০টার বেশি ফাইল নেয় না,
     তাই দুইবারে দিন:
       প্রথমে শুধু "src" ফোল্ডারটা টেনে ছাড়ুন, তারপর Commit changes।
       এরপর Add file > Upload files থেকে বাকি সব ফাইল ও ফোল্ডার দিন, আবার Commit changes।

ধাপ ২ - AI Studio-তে খুলুন
  ১. aistudio.google.com > Build
  ২. লেখার বক্সের + (Add files) > Import from GitHub > shadikabbo-ui
  ৩. প্রথম মেসেজ হিসেবে START-PROMPT.txt-এর পুরো লেখাটা দিন।

ধাপ ৩ - দেখুন ও ডিজাইন বদলান
  বাম পাশের কালো "PREVIEW" বোতাম থেকে Visitor, Free member, Paid member, Admin,
  Super Admin হিসেবে সাইট দেখা যায়। বোতামটা আসল সাইটে যাবে না।
  একবারে একটা করে বদল চাইবেন। যেমন: "Membership page er card gulo aro sundor koro".

ধাপ ৪ - Claude-কে ফেরত দিন
  AI Studio থেকে প্রজেক্টটা ZIP হিসেবে ডাউনলোড করুন। সেই zip Claude-কে দিয়ে
  CLAUDE-PROMPT.txt-এর লেখাটা দিন। Claude যাচাই করে Replit-এর zip বানিয়ে দেবে।

ধাপ ৫ - Replit
  Claude-এর দেওয়া zip Replit-এ আপলোড করে বলুন:
  "zip unzip koro, tar vitorer REPLIT_PROMPT.md puro poro ebong oi step onujayi kaj koro.
   Age Checkpoint nao. Publish korbe na, ami korbo."

মনে রাখবেন
- ডিজাইনের কাজ চলার সময় Replit-এ একই পেজের ডিজাইন বদলাবেন না, তাহলে মেলাতে ঝামেলা হবে।
- Replit-এ বড় কোনো বদল হয়ে গেলে নতুন সোর্স zip দিয়ে এই UI প্যাকেজ আবার বানিয়ে নিন।
- এখানে নতুন ডাটা বা নতুন ফিচার লাগলে (যেমন নতুন ফর্মের ঘর) সেটা সার্ভারেও বানাতে হয়,
  Claude-কে আলাদা করে বলবেন।
