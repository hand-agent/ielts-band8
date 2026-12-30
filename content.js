// Study content distilled from "Let's Talk IELTS" + practice banks written for this app.
window.CONTENT = {
  journey: [
    { month: "Maret", title: "Starting Point", note: "Mock test pertama", scores: { L: 6.5, R: 6.5, W: 5.5, S: 5.5, O: 6.0 } },
    { month: "April – Mei", title: "The Dark Times", note: "Belajar tidak terorganisir: buku grammar, Duolingo, kelas speaking umum." },
    { month: "Juni – Juli", title: "Effective Learning", note: "Fokus ke kelemahan + tutor: writing, speaking, grammar, collocation, vocabulary, ideas. Monitoring & evaluasi tiap sesi." },
    { month: "3 Agustus", title: "D-Day", note: "Hasil akhir (sempat diundur 1 bulan)", scores: { L: 8.5, R: 8.5, W: 7.0, S: 7.0, O: 8.0 } }
  ],
  lessons: [
    { t: "Prioritaskan kelemahan", d: "Writing & Speaking biasanya paling rendah — kerjakan dulu, jangan hanya latihan yang sudah kuat." },
    { t: "Punya arah & jadwal", d: "Buat jadwal mingguan dan patuhi. Aplikasi ini memberi checklist harian." },
    { t: "Mock test sejak awal", d: "Ukur level sekarang sedini mungkin supaya tahu gap ke 8.0." }
  ],
  // 0 = Minggu ... 6 = Sabtu (JS getDay)
  schedule: {
    1: { focus: "Writing Task 1", tasks: ["Tulis 1 essay Task 1 (20 menit)", "Evaluasi pakai checklist 4 kriteria", "Catat & organisir vocabulary baru"] },
    2: { focus: "Speaking", tasks: ["Storytelling: 1 cue card Part 2 (1+2 menit)", "Review 10 collocation speaking"] },
    3: { focus: "Listening", tasks: ["Mock test Listening, evaluasi, lalu re-test bagian yang salah", "Dengarkan podcast bahasa Inggris 20 menit"] },
    4: { focus: "Writing Task 2", tasks: ["Tulis 1 essay Task 2 (40 menit)", "Evaluasi + catat vocabulary & collocation baru"] },
    5: { focus: "Speaking", tasks: ["Ngobrol dengan teman / AI (Part 1 & 3)", "Review 10 collocation speaking"] },
    6: { focus: "Reading", tasks: ["Mock test Reading & evaluasi", "Baca 2 berita / artikel"] },
    0: { focus: "Evaluation Day", tasks: ["Full mock test: Listening, Reading, Writing, Speaking", "Speaking: shadowing 10 menit", "Catat skor di menu Progress"] }
  },
  resources: [
    { name: "Jumpinto.com", kind: "Gratis", plus: "Mudah diakses", minus: "Transkrip kurang bagus" },
    { name: "ielts.cathoven.com", kind: "Gratis", plus: "Scoring detail", minus: "Penggunaan & feedback terbatas" },
    { name: "YouTube: IELTS Advantage, English Pro Tips, Fast Track IELTS", kind: "Gratis", plus: "Strategi praktis", minus: "" },
    { name: "ChatGPT / Claude", kind: "Gratis", plus: "Partner speaking & feedback writing (pakai tombol 'Salin prompt' di app ini)", minus: "" },
    { name: "Oneielts.com (USD 9.99/bulan)", kind: "Berbayar", plus: "Video transkrip mock speaking, scoring detail, roadmap", minus: "Tes berbasis Oneielts beda dengan Cambridge" },
    { name: "Tutor online (±300–350K IDR / 10 sesi)", kind: "Berbayar", plus: "Strategi praktis, feedback, e-book", minus: "" }
  ],
  band8: {
    Listening: "Raw score 35–36 / 40 = band 8.0. Kamu boleh salah maksimal 4–5 soal.",
    Reading: "Raw score 35–36 / 40 (Academic) = band 8.0. Waspadai paraphrase & T/F/NG.",
    Writing: "Band 8: menjawab semua bagian soal dengan posisi jelas, paragraf logis dan kohesif, vocabulary luas & tepat (collocation natural, salah sesekali), mayoritas kalimat bebas error dengan struktur yang bervariasi.",
    Speaking: "Band 8: lancar dengan jarang ragu, ide berkembang runtut, vocabulary & idiom dipakai luwes, mix struktur kompleks hampir tanpa error, pengucapan mudah dipahami sepanjang waktu."
  },
  listening: {
    format: "4 part · 40 soal · 30 menit",
    parts: [
      ["Part 1", "Percakapan sosial sehari-hari", "Tantangan: akurasi detail"],
      ["Part 2", "Monolog sosial sehari-hari", "Tantangan: mengikuti deskripsi & arah"],
      ["Part 3", "Diskusi akademik / edukasi", "Tantangan: memahami opini & maksud pembicara"],
      ["Part 4", "Monolog akademik", "Tantangan: informasi kompleks & vocabulary akademik"]
    ],
    general: ["Baca instruksi tertulis dulu.", "Baca soal & pilihan jawaban saat instruksi diputar.", "Highlight keyword.", "Lebih baik lewati soal yang terlewat — jangan terpaku.", "Waspadai angka mirip, kode pos, nama asing, dan tanggal."],
    types: [
      { name: "Multiple Choice", tips: ["Baca soal & pilihan lebih dulu", "Jangan pilih jawaban pertama yang terdengar (sering distraktor)", "Highlight keyword sebelum rekaman mulai", "Pahami alur ceritanya"] },
      { name: "Matching", tips: ["Urutan list sering sama dengan rekaman", "Baca list & pilihan dulu", "Coba prediksi sebelum mendengar", "Cocokkan sambil mendengar"] },
      { name: "Table, Notes & Summary Completion", tips: ["Baca instruksi (batas jumlah kata!)", "Highlight keyword sebelum rekaman", "Prediksi jenis jawaban (angka, nama, kata benda...)", "Cek ejaan"] },
      { name: "Labelling a Map / Plan", tips: ["Tentukan titik awal", "Pelajari landmark utama", "Dengarkan signpost", "Ikuti arah sambil mendengar"], problems: ["Tidak familiar dengan vocabulary arah & functional language"] }
    ],
    mapVocab: ["at the top / at the bottom", "on the left / on the right / on the far side", "North / South / East / West", "to the north / to the west", "slightly west of", "in the southwest / in the northeast", "in the middle of / in the centre of", "above / below", "inside / outside", "opposite / in front of", "left-hand side / right-hand side", "clockwise / anticlockwise", "a little beyond", "just past", "before you get to", "adjoining"]
  },
  reading: {
    format: "3 passage · 40 soal · 60 menit",
    timing: [["Passage 1", "13 soal", 15], ["Passage 2", "13 soal", 20], ["Passage 3", "14 soal", 25]],
    general: ["Manajemen waktu (lihat timer di bawah).", "Pahami tiap tipe soal.", "Baca soal dulu sebelum membaca passage.", "Perhatikan paraphrase dan fakta.", "Skimming adalah kunci."],
    types: [
      { name: "True / False / Not Given", tips: ["Cari fakta / informasi", "Baca soal dulu & highlight keyword", "Skim passage", "Pahami konteks"] },
      { name: "Yes / No / Not Given", tips: ["Menilai OPINI penulis", "Cari opinion marker (I believe, arguably, it is clear that...)", "Urutan soal sama dengan teks"] },
      { name: "Multiple Choice", tips: ["Baca soal dulu & highlight keyword", "Skim passage", "Pahami konteks"] },
      { name: "Sentence & Table Completion", tips: ["Cek instruksi (batas kata)", "Highlight keyword", "Temukan informasi dengan teliti", "Urutan soal sama dengan teks"] },
      { name: "Summary Completion", tips: ["Cek instruksi", "Highlight keyword", "Prediksi jawaban sebelum membaca", "Hampir semua soal urut sesuai teks"] },
      { name: "Matching Sentences", tips: ["Highlight keyword", "Prediksi jawaban sebelum membaca", "Waspadai sinonim & paraphrase"] },
      { name: "Matching Headings", tips: ["Kerjakan tipe ini DULU", "Ringkas tiap paragraf sebelum membaca heading", "Cocokkan & bandingkan"] },
      { name: "Matching Names", tips: ["Highlight nama saat skimming", "Highlight keyword"] },
      { name: "Matching Information", tips: ["Kerjakan TERAKHIR", "Highlight keyword", "Cek seluruh kalimat"] }
    ]
  },
  writing: {
    criteria: ["Task Achievement / Response", "Coherence & Cohesion", "Lexical Resource", "Grammatical Range & Accuracy"],
    task1: {
      meta: "150 kata · 20 menit · 33,3% nilai writing",
      timing: [["Plan", 3], ["Write", 15], ["Check", 2]],
      general: ["Manajemen waktu 3 : 15 : 2", "Pilih tren yang relevan & buat perbandingan", "Tulis tren yang sama dalam satu paragraf", "Baca essay contoh & pahami strukturnya", "Pelajari vocabulary spesifik tiap tipe soal"],
      types: [
        { name: "Line graph", key: "Line", q: "The graph gives information about the number of jobs in four sectors of the economy in the US between 1960 and 2020.", overview: "Retail and healthcare tended to increase, while manufacturing and agriculture experienced a downward trend.", b1: "Titik awal, tertinggi & terendah retail dan healthcare.", b2: "Titik awal, tertinggi & terendah manufacturing dan agriculture." },
        { name: "Bar chart", key: "Bar", q: "The chart below provides information about the total number of minutes (in billions) spent on phone calls in Australia, divided into three types, from 1998 to 2005.", overview: "National and international, and mobile telephone calls had increased, while local landline calls fluctuated.", b1: "Titik awal, tertinggi & terendah panggilan national/international dan mobile.", b2: "Titik awal, tertinggi & terendah panggilan local landline." },
        { name: "Pie chart", key: "Pie", q: "The charts below show the average amounts of three types of nutrients in typical meals, all of which can be unhealthy if consumed too much.", overview: "Sodium and saturated fat consumption was highest at dinner, while added sugar was commonly found in snacks.", b1: "Proporsi terbesar & terkecil sodium dan saturated fat.", b2: "Proporsi terbesar & terkecil added sugar." },
        { name: "Table", key: "Table", q: "The first table shows changes in the total population of New York City from 1800 to 2000. The second and third tables show changes in the population of the five districts over the same period.", overview: "The population of New York City increased, with Manhattan fluctuating and other districts increasing. Although Manhattan remained the biggest in 1800 and 1900, the four other districts combined overtook it in 2000.", b1: "Penjelasan detail perubahan tiap distrik dari tahun ke tahun.", b2: "" },
        { name: "Process diagram", key: "Process", q: "The diagram below shows how fabric is manufactured from bamboo.", overview: "It is a man-made, linear process consisting of nine stages. It starts with the planting of bamboo in spring and ends with the production of the final product.", b1: "Tahap 1 – 4", b2: "Tahap 5 – 9" },
        { name: "Map", key: "Map", q: "The plans show a harbour in 2000 and how it looks today.", overview: "Overall, Porth Harbour has been transformed, becoming more tourism-oriented, whereas previously it was mainly used for transportation.", b1: "Sebelum pembangunan / sisi barat", b2: "Setelah pembangunan / sisi timur" }
      ]
    },
    task2: {
      meta: "250 kata · 40 menit · 66,7% nilai writing",
      timing: [["Plan", 5], ["Write", 30], ["Check", 5]],
      general: ["Manajemen waktu 5 : 30 : 5", "Fail to plan is planning to fail", "Identifikasi tipe soal & pahami instruksi", "Pegang ide pertama yang terpikir", "Tulis essay yang jelas, ringkas, sederhana", "Baca essay contoh & pahami strukturnya", "Baca berbagai artikel untuk ide & vocabulary", "Catat vocabulary & struktur grammar baru"],
      types: [
        { name: "Opinion (Agree / Disagree)", intro: "Paraphrase soal + nyatakan stance & alasan", b1: "Alasan 1, penjelasan, contoh", b2: "Alasan 2, penjelasan, contoh" },
        { name: "Discussion (Discuss both views)", intro: "Paraphrase soal + nyatakan stance & alasan", b1: "Pandangan 1, penjelasan, contoh", b2: "Pandangan 2, penjelasan, contoh" },
        { name: "Advantages vs Disadvantages", intro: "Paraphrase soal + nyatakan stance & alasan", b1: "Keuntungan, penjelasan, contoh", b2: "Kerugian, penjelasan, contoh" },
        { name: "Problem & Solution", intro: "Paraphrase soal + jelaskan penyebab & solusi", b1: "Penyebab, penjelasan, contoh", b2: "Solusi, penjelasan, contoh" },
        { name: "Positive or Negative", intro: "Paraphrase soal + nyatakan stance & alasan", b1: "Alasan 1, penjelasan, contoh", b2: "Alasan 2, penjelasan, contoh" },
        { name: "Multi-part (Two-part question)", intro: "Paraphrase soal + jawaban 1 & 2", b1: "Jawaban 1, penjelasan, contoh", b2: "Jawaban 2, penjelasan, contoh" }
      ],
      peel: {
        point: "Encouraging people to live in the heart of the city wouldn't solve the transportation issues.",
        explanation: [
          ["Why", "This means that the city would be more crowded as newcomers come and settle down."],
          ["How", "With the same quality of public transportation, traffic jams would be worse."],
          ["Short-term effect", "Additionally, trains and buses would be more packed and less convenient for commuting."],
          ["Long-term effect", "Furthermore, this policy would eventually lead to another problem: a housing crisis, as demand rises while supply remains the same."]
        ],
        example: "For example, Jakarta has experienced severe traffic problems as the number of migrants has been increasing lately. If such a policy were implemented in Jakarta without proper improvement of its public transportation, existing congestion and overcrowding would become even more severe.",
        link: "Therefore, I do not support this view since it would not be practical at all."
      },
      grammar: [
        ["V-ing + main clause", "Having access to better public transportation, people can significantly reduce their commuting time and costs."],
        ["By + V-ing", "Policymakers could improve life expectancy by providing free, accessible healthcare."],
        ["With + noun + V-ing, main clause", "With the internet becoming increasingly accessible, communication has improved significantly."],
        ["Given that / Considering that", "Given that the risk of obesity is increasing, improving public healthcare should be prioritised by governments."],
        ["Not only ... but also", "The government should focus not only on improving education but also on reducing poverty."],
        ["Inversion", "Not only should the government focus on improving education, but it should also focus on reducing poverty."]
      ]
    },
    prompts1: [
      { type: "Line", text: "The line graph shows the percentage of households with internet access in four countries between 2000 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant." },
      { type: "Bar", text: "The bar chart compares the average weekly hours spent on four leisure activities by men and women in one country in 2022. Summarise the information by selecting and reporting the main features, and make comparisons where relevant." },
      { type: "Pie", text: "The pie charts show the sources of electricity production in one country in 1990 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant." },
      { type: "Table", text: "The table gives information about the number of international students at five universities in 2010, 2015 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant." },
      { type: "Process", text: "The diagram illustrates the stages involved in recycling plastic bottles into new products. Summarise the information by selecting and reporting the main features." },
      { type: "Map", text: "The maps show a town centre in 1995 and the present day. Summarise the information by selecting and reporting the main features, and make comparisons where relevant." }
    ],
    prompts2: [
      { type: "Opinion", text: "Some people believe that university education should be free for all students, regardless of their financial background. To what extent do you agree or disagree?" },
      { type: "Opinion", text: "Governments should spend more money on public transportation rather than building new roads. To what extent do you agree or disagree?" },
      { type: "Discussion", text: "Some people think that children should start learning a foreign language at primary school, while others believe it is better to begin at secondary school. Discuss both views and give your own opinion." },
      { type: "Discussion", text: "Some people believe that working from home benefits both employees and employers, while others think it has a negative effect on productivity. Discuss both views and give your own opinion." },
      { type: "Adv/Disadv", text: "More and more people are using artificial intelligence tools at work. Do the advantages of this development outweigh the disadvantages?" },
      { type: "Problem/Solution", text: "In many cities, traffic congestion is becoming a serious problem. What are the causes of this problem, and what measures could be taken to solve it?" },
      { type: "Problem/Solution", text: "Many young people today lead a sedentary lifestyle. What are the reasons for this, and what can be done to encourage them to be more active?" },
      { type: "Positive/Negative", text: "Nowadays, many families have both parents working full-time. Is this a positive or negative development?" },
      { type: "Multi-part", text: "Celebrity endorsement is widely used in advertising. Why do companies use celebrities to promote their products? Is this a good way to influence consumer behaviour?" },
      { type: "Opinion", text: "Protecting the environment should be the responsibility of individuals rather than governments. To what extent do you agree or disagree?" }
    ]
  },
  speaking: {
    criteria: ["Fluency & Coherence", "Lexical Resource", "Grammatical Range & Accuracy", "Pronunciation"],
    general: ["Siapkan diri (idea bank & vocab bank)", "JANGAN hafalkan jawaban — examiner bisa membedakan", "Jangan overthinking", "Bicara seperti ngobrol dengan teman", "Tatap mata examiner"],
    challenges: [["Fluency", "Talk more, think less"], ["Vocabulary terbatas", "Bangun vocab bank"], ["Kesalahan grammar", "Keep it simple & latihan konsisten"], ["Kehabisan ide", "Bangun idea bank topik umum"]],
    part1: {
      meta: "10–12 soal · 4–5 menit · jawaban 2–3 kalimat",
      tips: ["Hindari jawaban satu kata", "Jangan hafalkan jawaban", "Pelajari vocabulary spesifik topik", "Tunjukkan range grammar & vocabulary"],
      method: "ARE — Answer, Reason, Explanation/Example",
      examples: [
        { q: "Is there anything you dislike about your job?", a: "Yes, it is my routine.", r: "Even though it's rewarding, my job is kind of monotonous.", e: "For example, I've been preparing the same report every day for almost 5 years." },
        { q: "Do you cook?", a: "No, I don't cook as much as I used to...", r: "...since I've been busy with my work lately.", e: "Back then, I used to prepare home-cooked meals because they're healthier." }
      ]
    },
    part2: {
      meta: "Persiapan 1 menit · bicara nonstop 2 menit · 4 bullet point",
      tips: ["Gunakan 1 menit persiapan dengan bijak", "Tulis keyword, bukan kalimat lengkap", "Ikuti poin cue card sebagai panduan", "Gunakan storytelling untuk mengembangkan jawaban"],
      example: {
        card: "Describe a tourist attraction in your country that you would recommend.",
        notes: [
          ["Intro & poin 1", "I'd love to tell you about... · famous spot my family visited last year · Limpakuwus pine forest; on my bucket list; hidden gem"],
          ["Poin 2", "Mount Slamet, Purwokerto; quite far from city centre; by car; 1 hour"],
          ["Poin 3", "Picnic; swimming in waterfall; rainbow slide"],
          ["Poin 4", "Quite cheap; under 250K IDR; breathtaking views; enjoy nature"]
        ]
      }
    },
    part3: {
      meta: "5–6 soal · 4–5 menit · diskusi",
      tips: ["Jawab pertanyaan secara langsung", "Pakai 'we', 'people', 'society'", "Fokus pada satu ide dan jelaskan secara mendalam", "Pahami tipe tiap pertanyaan"],
      area: { name: "AREA — Answer, Reason (Why/How/Result), Example, Alternative", best: ["Opinions", "Reasons & causes", "Effects & consequences", "Future & predictions", "Problems & solutions"],
        ex: { q: "Do you think online learning is as effective as traditional classroom learning?", steps: [["Answer", "I don't think so."], ["Why", "There are distractions when students study online, which can disrupt their concentration."], ["How", "They may use their gadgets for other activities instead of focusing on their lessons."], ["Result", "As a result, they may struggle to concentrate, which could negatively affect their academic performance."], ["Example", "For example, some students might spend more time scrolling through Instagram than watching their online lectures."]] } },
      two: { name: "TWO-SIDED — Answer, Group A, Group B, Conclusion", best: ["Comparisons", "Advantages & disadvantages", "Changes & trends"],
        ex: { q: "How does the use of technology differ between younger and older generations?", steps: [["Answer", "I'd say the elderly face more challenges than younger generations."], ["Group A", "Older people may be more likely to use technology for practical purposes, such as communicating with family members and managing daily activities."], ["Group B", "Meanwhile, younger people are generally more familiar with digital devices and tend to use technology for entertainment, education and work."], ["Conclusion", "Therefore, younger generations may adapt more quickly to emerging technologies, while some older people might need more time."]] } }
    },
    expressions: {
      "Opini positif": ["Yes, definitely", "I think so", "I suppose so", "I completely agree"],
      "Opini negatif": ["No, I don't think so", "I disagree", "I'm not entirely sure I agree with that"],
      "Opini kondisional": ["It depends on the situation", "In some cases", "It's largely determined by...", "It really comes down to..."],
      "Buying time": ["That's an interesting question", "I've never really thought about that before", "I'm not really sure. If I had to say...", "Let me think about that for a moment"]
    },
    linking: {
      "Menambah ide": ["Furthermore", "Moreover", "In addition", "Besides"],
      "Kontras": ["However", "Nevertheless", "On the other hand", "Whereas"],
      "Alasan": ["Because", "Since", "As", "Given that", "This is mainly because"],
      "Contoh": ["For example", "For instance", "To illustrate"],
      "Hasil": ["As a result", "Consequently", "Therefore"],
      "Penekanan": ["In particular", "Especially", "More importantly"],
      "Kesimpulan": ["Thus", "Overall", "At the end of the day"],
      "Perspektif pribadi": ["From my experience", "From my point of view", "From my perspective"]
    },
    // Part 1 questions per topic (index matches BANK.speaking topics)
    p1: {
      "Family & Friends": ["Do you have a big or small family?", "How often do you spend time with your family?", "Who are you closest to in your family?", "Do you prefer spending time with friends or family?", "How do you usually keep in touch with your friends?"],
      "House, Neighbourhood, Hometown": ["Do you live in a house or an apartment?", "What's your favourite room in your home?", "What do you like about your neighbourhood?", "Where is your hometown?", "Has your hometown changed much in recent years?"],
      "Work & Study": ["Do you work or are you a student?", "Why did you choose that job / major?", "What do you like most about your work or studies?", "Is there anything you dislike about your job?", "What would you like to do in the future?"],
      "Hobbies": ["What do you like to do in your free time?", "Have your hobbies changed since you were a child?", "Is there a hobby you'd like to try in the future?", "Do you prefer indoor or outdoor activities?"],
      "Travel": ["Do you like travelling?", "Where did you go on your last holiday?", "Do you prefer travelling alone or with others?", "What's the best way to travel in your country?", "Where would you like to travel in the future?"],
      "Books": ["Do you like reading books?", "What kind of books do you enjoy?", "Do you prefer e-books or printed books?", "Did you read a lot when you were a child?"],
      "Food": ["What's your favourite food?", "Do you cook?", "Do you prefer eating at home or eating out?", "Is there any food you didn't like as a child but like now?", "What's a traditional dish from your country?"],
      "Movies": ["Do you like watching movies?", "What kind of movies do you enjoy?", "Do you prefer watching movies at home or at the cinema?", "What's the last movie you watched?", "Who is your favourite actor?"],
      "Health & Fitness": ["Do you do any exercise?", "How do you stay healthy?", "Do you think you have a healthy lifestyle?", "Is it easy to keep fit where you live?", "Do you get enough sleep?"]
    },
    p2: [
      { card: "Describe a tourist attraction in your country that you would recommend.", points: ["what the tourist attraction is", "where in your country it is", "what visitors can see and do there", "and explain why you would recommend it"], topic: "Travel" },
      { card: "Describe a person in your family who you admire.", points: ["who this person is", "what he or she is like", "what he or she has done", "and explain why you admire this person"], topic: "Family & Friends" },
      { card: "Describe a book you read that you found useful.", points: ["what the book was", "when and where you read it", "what it was about", "and explain why you found it useful"], topic: "Books" },
      { card: "Describe a memorable meal you had.", points: ["where you had it", "who you were with", "what you ate", "and explain why it was memorable"], topic: "Food" },
      { card: "Describe a film you watched recently that you enjoyed.", points: ["what the film was", "when and where you watched it", "what it was about", "and explain why you enjoyed it"], topic: "Movies" },
      { card: "Describe a hobby you enjoy doing.", points: ["what the hobby is", "when you started it", "how often you do it", "and explain why you enjoy it"], topic: "Hobbies" },
      { card: "Describe the place where you live.", points: ["where it is", "what it looks like", "who you live with", "and explain how you feel about living there"], topic: "House, Neighbourhood, Hometown" },
      { card: "Describe a goal you achieved at work or in your studies.", points: ["what the goal was", "how you achieved it", "who helped you", "and explain how you felt after achieving it"], topic: "Work & Study" },
      { card: "Describe a healthy habit you have.", points: ["what the habit is", "when you started it", "how it has affected your life", "and explain why you think it is a good habit"], topic: "Health & Fitness" },
      { card: "Describe a time you learned something new.", points: ["what you learned", "when and where you learned it", "how you learned it", "and explain how you felt about it"], topic: "Work & Study" },
      { card: "Describe a trip you would like to take in the future.", points: ["where you would like to go", "who you would go with", "what you would do there", "and explain why you want to take this trip"], topic: "Travel" },
      { card: "Describe a friend you have known for a long time.", points: ["who this friend is", "how you met", "what you usually do together", "and explain why you are still friends"], topic: "Family & Friends" }
    ],
    p3: [
      { q: "Do you think online learning is as effective as traditional classroom learning?", m: "AREA", type: "Opinion" },
      { q: "Why do some students prefer studying online rather than attending physical classes?", m: "AREA", type: "Reasons" },
      { q: "How does the use of technology differ between younger and older generations?", m: "TWO", type: "Comparison" },
      { q: "How is the way people learn today different from the way people learned in the past?", m: "TWO", type: "Change" },
      { q: "Why is tourism important for a country's economy?", m: "AREA", type: "Reasons" },
      { q: "What are the advantages and disadvantages of mass tourism?", m: "TWO", type: "Adv/Disadv" },
      { q: "Do you think people read fewer books today than in the past?", m: "TWO", type: "Change" },
      { q: "How will families change in the next 20 years?", m: "AREA", type: "Prediction" },
      { q: "What can governments do to encourage people to live healthier lives?", m: "AREA", type: "Solution" },
      { q: "Is it better for children to grow up in a city or in the countryside?", m: "TWO", type: "Comparison" },
      { q: "What effects does working from home have on people's lives?", m: "AREA", type: "Effects" },
      { q: "Why do people enjoy watching films about real events?", m: "AREA", type: "Reasons" },
      { q: "How have eating habits in your country changed in recent years?", m: "TWO", type: "Change" },
      { q: "Should hobbies be taught at school?", m: "AREA", type: "Opinion" },
      { q: "What problems does traffic congestion cause in big cities, and how can they be solved?", m: "AREA", type: "Problem" }
    ]
  },
  tenses: [
    { name: "Present Simple", use: "Kebiasaan, rutinitas, fakta & kebenaran umum", pos: "S + V1 + complement", neg: "S + do/does + not + V1", q: "Do/Does + S + V1?", ex: ["Many students practise IELTS every day.", "I don't study IELTS on Saturdays.", "Do you usually listen to English podcasts?"], time: ["always", "usually", "often", "sometimes", "rarely", "never", "every day / week / month", "on Mondays"] },
    { name: "Past Simple", use: "Aksi selesai, rutinitas masa lalu, urutan kejadian di masa lalu", pos: "S + V2 + complement", neg: "S + did + not + V1", q: "Did + S + V1?", ex: ["I took my first mock test in March.", "I didn't attend the first session.", "When did you start your IELTS preparation?"], time: ["yesterday", "last night / week / year", "two days ago", "in 2020", "when I was a child", "the other day"] },
    { name: "Future Simple", use: "Prediksi, janji, tawaran, kesediaan", pos: "S + will + V1", neg: "S + will not (won't) + V1", q: "Will + S + V1?", ex: ["I will take mock tests after learning basic English.", "The changes won't happen overnight.", "Will you take the IELTS test next month?"], time: ["tomorrow", "next week / month / year", "soon", "later", "in the future", "one day"] },
    { name: "Present Perfect", use: "Pengalaman sampai sekarang tanpa waktu spesifik; aksi lampau yang relevan sekarang", pos: "S + has/have + V3", neg: "S + has/have + not + V3", q: "Has/Have + S + V3?", ex: ["I have completed several mock tests.", "She hasn't received her result yet.", "Have you ever taken an IELTS mock test?"], time: ["already", "yet", "just", "ever", "never", "recently", "so far", "up to now", "since / for"] },
    { name: "Present Continuous", use: "Aksi yang sedang berlangsung sekarang / sekitar saat ini", pos: "S + am/is/are + V-ing", neg: "S + am/is/are + not + V-ing", q: "Am/Is/Are + S + V-ing?", ex: ["I'm preparing for my test this week.", "They aren't attending the IELTS class.", "Are you studying English at the moment?"], time: ["now", "right now", "at the moment", "currently", "today", "this week / month", "these days"] },
    { name: "Present Perfect Continuous", use: "Aksi yang dimulai di masa lalu & masih berlangsung, menekankan durasi", pos: "S + has/have + been + V-ing", neg: "S + has/have + not + been + V-ing", q: "Has/Have + S + been + V-ing?", ex: ["I've been working at ABC for six months.", "He hasn't been sleeping well recently.", "Have you been preparing for the IELTS test?"], time: ["for", "since", "all day", "all morning", "lately", "recently", "how long"] }
  ],
  tenseQuiz: [
    ["I ___ (take) my first mock test last March.", "took", "Past Simple"],
    ["She ___ (not / receive) her result yet.", "hasn't received", "Present Perfect"],
    ["I ___ (work) at ABC for six months, and I still enjoy it.", "have been working", "Present Perfect Continuous"],
    ["Many students ___ (practise) IELTS every day.", "practise", "Present Simple"],
    ["Look! They ___ (attend) the online class right now.", "are attending", "Present Continuous"],
    ["I think the changes ___ (not / happen) overnight.", "won't happen", "Future Simple"],
    ["___ you ever ___ (take) an IELTS mock test?", "have taken", "Present Perfect"],
    ["When I was a child, I ___ (read) comics every weekend.", "read", "Past Simple"],
    ["He ___ (not / sleep) well lately.", "hasn't been sleeping", "Present Perfect Continuous"],
    ["These days, more people ___ (work) from home.", "are working", "Present Continuous"],
    ["I ___ (just / finish) my Task 2 essay.", "have just finished", "Present Perfect"],
    ["The museum ___ (open) at 9 a.m. every day.", "opens", "Present Simple"],
    ["Next year, I ___ (pursue) a master's degree abroad.", "will pursue", "Future Simple"],
    ["We ___ (visit) Mount Slamet two years ago.", "visited", "Past Simple"],
    ["How long ___ you ___ (prepare) for the test?", "have been preparing", "Present Perfect Continuous"]
  ]
};
