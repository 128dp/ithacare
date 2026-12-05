/* Ithacare demo data. ALL DATA IS ILLUSTRATIVE AND FICTIONAL. No real patients.
   Codes (HPO / ORPHA) are used for illustration; verify before any real use. */
window.ITHA = window.ITHA || {};
(function (I) {
  I.TODAY = '2026-12-04';

  /* ---------------- Lexicon used by the demo extractor ----------------
     In production an LLM does extraction with structured output; the codes
     are then checked against a local HPO/ORPHA lookup like this one. */
  I.LEXICON = [
    // Symptoms (HPO)
    { type: 'symptom', label: 'Delayed speech and language development', code: 'HP:0000750', plain: 'speech developing later than expected', p: ['speech delay', 'delayed speech', 'only a few words', 'around \\d+ single words'] },
    { type: 'symptom', label: 'Hyperactivity', code: 'HP:0000752', plain: 'very high energy, hard to settle', p: ['hyperactiv\\w*', 'very active'] },
    { type: 'symptom', label: 'Sleep disturbance', code: 'HP:0002360', plain: 'sleep problems', p: ['sleep(?:ing)? (?:problems|difficult\\w*|disturbance)', 'sleep (?:remains|is|has been) (?:difficult|worse|poor)', 'waking several times'] },
    { type: 'symptom', label: 'Recurrent otitis media', code: 'HP:0000403', plain: 'ear infections that keep coming back', p: ['(?:recurrent|repeated|frequent) ear infections'] },
    { type: 'symptom', label: 'Hearing impairment', code: 'HP:0000365', plain: 'hearing loss', p: ['hearing loss', 'hearing impairment', 'wears hearing aids'] },
    { type: 'symptom', label: 'Coarse facial features', code: 'HP:0000280', plain: 'facial features doctors call "coarse"', p: ['coarse facial features', 'coarse features'] },
    { type: 'symptom', label: 'Developmental regression', code: 'HP:0002376', plain: 'losing skills they had before', p: ['loss of (?:skills|words)', 'lost (?:some )?words'] },
    { type: 'symptom', label: 'Seizure', code: 'HP:0001250', plain: 'possible seizures (short episodes of staring and not responding)', p: ['absence seizures?', 'seizures?'] },
    { type: 'symptom', label: 'Constipation', code: 'HP:0002019', plain: 'constipation', p: ['constipat\\w*'] },
    { type: 'symptom', label: 'Gait disturbance', code: 'HP:0001288', plain: 'walking is less steady', p: ['walking has become unsteady', 'unsteady (?:walking|gait)', 'falls more often'] },
    { type: 'symptom', label: 'Hypotonia', code: 'HP:0001252', plain: 'low muscle tone (floppiness)', p: ['low muscle tone', 'hypotoni\\w*'] },
    { type: 'symptom', label: 'Global developmental delay', code: 'HP:0001263', plain: 'learning and development slower in several areas', p: ['global developmental delay'] },
    { type: 'symptom', label: 'Motor delay', code: 'HP:0001270', plain: 'walking and moving skills coming later', p: ['not yet walking', 'motor delay'] },
    { type: 'symptom', label: 'Feeding difficulties', code: 'HP:0011968', plain: 'difficulties with feeding', p: ['feeding difficult\\w*', 'difficulty feeding'] },
    { type: 'symptom', label: 'Strabismus', code: 'HP:0000486', plain: 'a squint (eyes not lined up)', p: ['squint', 'strabismus'] },
    { type: 'symptom', label: 'Ataxia', code: 'HP:0001251', plain: 'wobbly, unsteady movements', p: ['ataxi\\w*', 'wobbly'] },
    { type: 'symptom', label: 'Weight loss', code: 'HP:0001824', plain: 'losing weight', p: ['losing weight', 'weight loss'] },

    // Diagnoses (ORPHA)
    { type: 'diagnosis', label: 'Sanfilippo syndrome type A (MPS IIIA)', code: 'ORPHA:79269', plain: 'Sanfilippo syndrome type A', p: ['sanfilippo syndrome type a', 'mps iiia'] },

    // Tests
    { type: 'test', label: 'Urine glycosaminoglycans (GAGs)', about: ['ORPHA:79269'], code: 'LOINC (mapping planned)', plain: 'urine test for GAGs', p: ['urine gags'] },
    { type: 'test', label: 'Enzyme assay (sulfamidase)', about: ['ORPHA:79269'], code: 'LOINC (mapping planned)', plain: 'enzyme blood test', p: ['enzyme assay'] },
    { type: 'test', label: 'Genetic test (SGSH gene)', about: ['ORPHA:79269'], code: 'LOINC (mapping planned)', plain: 'genetic test', p: ['sgsh gene'] },
    { type: 'test', label: 'Hearing test', about: ['HP:0000365', 'HP:0000403'], code: 'LOINC (mapping planned)', plain: 'hearing test', p: ['hearing test'] },
    { type: 'test', label: 'EEG', about: ['HP:0001250'], code: 'LOINC (mapping planned)', plain: 'EEG (a test that records brain activity)', p: ['\\beeg\\b'] },
    { type: 'test', label: 'MRI brain', about: ['HP:0002376', 'HP:0001251', 'HP:0001288'], code: 'LOINC (mapping planned)', plain: 'MRI scan of the brain', p: ['mri scan of the brain', '\\bmri brain\\b'] },
    { type: 'test', label: 'Chromosomal microarray', about: ['HP:0001263'], code: 'LOINC (mapping planned)', plain: 'chromosome test (microarray)', p: ['microarray'] },
    { type: 'test', label: 'Whole genome sequencing', about: ['HP:0001263', 'HP:0001252'], code: 'LOINC (mapping planned)', plain: 'whole genome test', p: ['whole genome sequencing'] },

    // Medicines
    { type: 'medicine', label: 'Melatonin', about: ['HP:0002360'], code: 'dm+d (mapping planned)', plain: 'melatonin (sleep medicine)', p: ['melatonin'] },
    { type: 'medicine', label: 'Macrogol (Movicol)', about: ['HP:0002019'], code: 'dm+d (mapping planned)', plain: 'Movicol (for constipation)', p: ['movicol', 'macrogol'] },

    // Referrals (services)
    { type: 'referral', label: 'Audiology', about: ['HP:0000365', 'HP:0000403'], code: 'service', plain: 'the hearing service (audiology)', p: ['audiology'] },
    { type: 'referral', label: 'Clinical genetics', about: ['HP:0001263', 'HP:0000280', 'HP:0000750'], code: 'service', plain: 'clinical genetics', p: ['clinical genetics'] },
    { type: 'referral', label: 'Metabolic medicine', about: ['ORPHA:79269'], code: 'service', plain: 'the metabolic team', p: ['metabolic (?:team|clinic)'] },
    { type: 'referral', label: 'Sleep clinic', about: ['HP:0002360'], code: 'service', plain: 'the sleep clinic', p: ['sleep clinic'] },
    { type: 'referral', label: 'Physiotherapy', about: ['HP:0001288', 'HP:0001251', 'HP:0001270', 'HP:0001252'], code: 'service', plain: 'physiotherapy', p: ['physiotherap\\w*'] },
    { type: 'referral', label: 'Dietitian', about: ['HP:0011968', 'HP:0001824'], code: 'service', plain: 'a dietitian', p: ['dietitian', 'dietician'] },
    { type: 'referral', label: 'Ophthalmology', about: ['HP:0000486'], code: 'service', plain: 'the eye clinic (ophthalmology)', p: ['ophthalmology'] },
    { type: 'referral', label: 'General paediatrics', about: ['HP:0001263', 'HP:0001252', 'HP:0011968'], code: 'service', plain: 'general paediatrics', p: ['general paediatrics'] },
    { type: 'referral', label: 'Paediatric neurology', about: ['HP:0001251'], code: 'service', plain: 'paediatric neurology', p: ['paediatric neurology'] }
  ];

  /* ---------------- Public knowledge graph ---------------- */
  I.CONDITIONS = [
    { code: 'ORPHA:79269', name: 'Sanfilippo syndrome type A (MPS IIIA)', group: 'Lysosomal / metabolic', charities: ['mps'], centres: ['northbridge'],
      overview: 'Sanfilippo syndrome (MPS III) is a rare inherited condition. The body cannot break down a sugar chain called heparan sulfate, which builds up and mainly affects the brain. Children often develop typically at first, then have speech delay, sleep problems and changes in behaviour, and later lose skills.',
      pathway: ['Urine GAG screen, then enzyme and genetic tests confirm the type', 'Referral to a specialist metabolic centre', 'Team around the child: neurology, audiology, sleep, physiotherapy, dietitian, palliative care', 'Clinical trials and natural history studies, discussed with the specialist'],
      source: 'Orphanet summary (paraphrased, illustrative)' },
    { code: 'UNDIAGNOSED', name: 'Undiagnosed genetic condition (SWAN)', group: 'Undiagnosed', charities: ['swan', 'gauk'], centres: ['stelms', 'northbridge'],
      overview: 'Many children with a genetic condition do not get a diagnosis straight away. Families can still get support based on needs, not labels. Genome tests can be re-analysed as knowledge grows, so a "no answer yet" can change over time.',
      pathway: ['GP, then general paediatrics', 'Clinical genetics review', 'Genome sequencing through the NHS Genomic Medicine Service', 'Re-analysis of results over time; research studies may help'],
      source: 'NHS Genomic Medicine Service and SWAN UK information (paraphrased, illustrative)' },
    { code: 'ORPHA:228349', name: 'CLN2 disease (Batten disease)', group: 'Neurological', charities: ['bdfa'], centres: ['northbridge'],
      overview: 'A rare inherited condition affecting the brain and eyes. It often starts with seizures and changes in speech and movement in early childhood.', pathway: ['Seizures lead to neurology review', 'Enzyme and genetic testing', 'Specialist centre care'], source: 'Orphanet summary (paraphrased, illustrative)' },
    { code: 'ORPHA:778', name: 'Rett syndrome', group: 'Neurodevelopmental', charities: ['rett'], centres: ['northbridge'],
      overview: 'A rare genetic condition that mainly affects girls. After early typical development, children may lose hand skills and speech.', pathway: ['Paediatric or neurology review', 'Genetic testing (MECP2)', 'Multidisciplinary support'], source: 'Orphanet summary (paraphrased, illustrative)' },
    { code: 'ORPHA:98896', name: 'Duchenne muscular dystrophy', group: 'Neuromuscular', charities: ['mduk'], centres: ['northbridge'],
      overview: 'A genetic condition that causes muscles to weaken over time, mostly in boys.', pathway: ['Raised CK blood test', 'Genetic testing', 'Neuromuscular centre care'], source: 'Orphanet summary (paraphrased, illustrative)' },
    { code: 'ORPHA:72', name: 'Angelman syndrome', group: 'Neurodevelopmental', charities: ['angelman'], centres: ['stelms'],
      overview: 'A rare genetic condition affecting the nervous system, with developmental delay, limited speech, and often seizures and sleep problems.', pathway: ['Developmental review', 'Genetic testing', 'Specialist and community support'], source: 'Orphanet summary (paraphrased, illustrative)' }
  ];

  I.SYMPTOM_INFO = {
    'HP:0002360': { text: 'Sleep problems are common in many rare conditions and are exhausting for the whole family.', who: 'Community paediatrics, sleep clinic', urgent: null },
    'HP:0001250': { text: 'A seizure is a burst of electrical activity in the brain. Some look like staring spells. Doctors use an EEG to look more closely.', who: 'Paediatric neurology, epilepsy nurse', urgent: 'Call 999 if a seizure lasts more than 5 minutes, or if your child is injured or has trouble breathing.' },
    'HP:0002019': { text: 'Constipation is common and very treatable. Diet, fluids and medicine can all help.', who: 'GP, dietitian, specialist team', urgent: null },
    'HP:0001288': { text: 'Changes in walking can mean more falls. Physiotherapists can help with exercises and equipment.', who: 'Physiotherapy, occupational therapy', urgent: null },
    'HP:0000752': { text: 'Very high energy and difficulty settling are common, and can be part of the condition rather than parenting.', who: 'Community paediatrics, specialist nurse', urgent: null },
    'HP:0000750': { text: 'Speech and language therapists can support communication, including signing and picture-based tools.', who: 'Speech and language therapy', urgent: null },
    'HP:0000365': { text: 'Hearing aids and support in school can make a big difference to communication.', who: 'Audiology, teacher of the deaf', urgent: null },
    'HP:0001252': { text: 'Low muscle tone affects posture, feeding and movement. Therapy can help build strength and skills.', who: 'Physiotherapy, occupational therapy', urgent: null },
    'HP:0011968': { text: 'Feeding difficulties can affect growth. A dietitian or speech and language therapist can assess swallowing and nutrition.', who: 'Dietitian, speech and language therapy', urgent: null },
    'HP:0001251': { text: 'Ataxia means movements are less coordinated. Doctors may arrange a scan to look more closely.', who: 'Paediatric neurology, physiotherapy', urgent: null },
    'HP:0001263': { text: 'Global developmental delay means a child is learning several skills later than expected. Support can start without a diagnosis.', who: 'Community paediatrics, child development team', urgent: null },
    'HP:0002376': { text: 'Losing skills is hard to watch. Tell your specialist team so they can plan support.', who: 'Specialist team, palliative and family support', urgent: null }
  };
  I.SYMPTOM_SOURCE = 'NHS and HPO information (paraphrased, illustrative)';

  I.CHARITIES = {
    mps: { name: 'MPS Society', note: 'UK charity for families affected by MPS and related diseases' },
    swan: { name: 'SWAN UK', note: 'Support for families of children with undiagnosed genetic conditions' },
    gauk: { name: 'Genetic Alliance UK', note: 'Umbrella charity for people with genetic, rare and undiagnosed conditions' },
    bdfa: { name: 'Batten Disease Family Association', note: 'UK support for families affected by Batten disease' },
    rett: { name: 'Rett UK', note: 'UK charity for families affected by Rett syndrome' },
    mduk: { name: 'Muscular Dystrophy UK', note: 'UK charity for people with muscle-wasting conditions' },
    angelman: { name: 'Angelman UK', note: 'UK charity for families affected by Angelman syndrome' }
  };
  I.CENTRES = {
    northbridge: { name: "Northbridge Children's Hospital (fictional)", services: 'Metabolic medicine, neurology, trials unit' },
    stelms: { name: "St Elm's Regional Genetics Service (fictional)", services: 'Clinical genetics, genome sequencing' }
  };

  /* Trials: fictional names and IDs. In the pilot these come live from ClinicalTrials.gov / ISRCTN. */
  I.TRIALS = [
    { id: 'DEMO-0001', short: 'HALO-3A', title: 'Gene therapy follow-up study in Sanfilippo type A', phase: 'Phase 1/2', sponsor: 'Halcyon Bio Ltd (fictional)', site: "Northbridge Children's Hospital", status: 'Active, not recruiting', conditions: ['ORPHA:79269'], ageMin: 2, ageMax: 10, genes: ['SGSH'], hasPlan: true },
    { id: 'DEMO-0002', short: 'SANDS', title: 'Natural history study of MPS III (observational)', phase: 'Observational', sponsor: 'UK MPS research consortium (fictional)', site: 'Multiple UK sites', status: 'Recruiting', conditions: ['ORPHA:79269'], ageMin: 1, ageMax: 18, hasPlan: true },
    { id: 'DEMO-0003', short: 'MERIDIAN-301', title: 'Oral substrate reduction therapy in MPS III', phase: 'Phase 2', sponsor: 'Meridian Rare Therapeutics (fictional)', site: "Northbridge Children's Hospital", status: 'Recruiting', conditions: ['ORPHA:79269'], ageMin: 2, ageMax: 12, hasPlan: false },
    { id: 'DEMO-0004', short: 'GENOME-NEXT', title: 'Re-analysis of genome data for undiagnosed children', phase: 'Observational', sponsor: 'University research network (fictional)', site: "St Elm's Regional Genetics Service", status: 'Recruiting', conditions: [], undiagnosed: true, ageMin: 0, ageMax: 16, hasPlan: true },
    { id: 'DEMO-0005', short: 'CLN2-ICV', title: 'Enzyme replacement in CLN2 disease, long-term extension', phase: 'Phase 3', sponsor: 'Example Pharma (fictional)', site: 'Multiple UK sites', status: 'Recruiting', conditions: ['ORPHA:228349'], ageMin: 1, ageMax: 18, hasPlan: true },
    { id: 'DEMO-0006', short: 'RETT-STEP', title: 'Hand function therapy in Rett syndrome', phase: 'Phase 2', sponsor: 'Example Biotech (fictional)', site: 'Multiple UK sites', status: 'Recruiting', conditions: ['ORPHA:778'], ageMin: 4, ageMax: 20, hasPlan: false }
  ];

  I.CONTINUITY = {
    'DEMO-0001': {
      contact: { name: 'Claire Bennett', role: 'Specialist nurse, metabolic team', phone: '0000 000 0000 (demo)' },
      data: 'Study data are held by the Northbridge research office. Under this plan the sponsor will transfer a copy to the NHS trust if the study closes, and a summary is kept in your Ithacare passport.',
      options: ['Continue NHS care with the metabolic team (no change to usual care)', 'Ask about the SANDS natural history study (recruiting)', 'Ask about early access schemes, if the treatment progresses elsewhere'],
      followUp: 'Safety follow-up visits at 3, 6 and 12 months, then yearly, continue at Northbridge even if dosing stops.',
      owner: 'Agreed by sponsor, trial site and MPS Society (illustrative)'
    },
    'DEMO-0002': { contact: { name: 'Study coordinator', role: 'SANDS UK hub', phone: '0000 000 0001 (demo)' }, data: 'Held by the consortium data centre; copy on request.', options: ['Continue NHS care'], followUp: 'Annual visits.', owner: 'Consortium (illustrative)' },
    'DEMO-0004': { contact: { name: 'Research genetic counsellor', role: "St Elm's", phone: '0000 000 0002 (demo)' }, data: 'Genome data stay in the NHS genomic record.', options: ['Continue NHS genetics follow-up'], followUp: 'Results shared through clinical genetics.', owner: 'University network (illustrative)' },
    'DEMO-0005': { contact: { name: 'Trial nurse', role: 'Site team', phone: '0000 000 0003 (demo)' }, data: 'Held by site.', options: ['Continue NHS care'], followUp: 'As per protocol.', owner: 'Sponsor (illustrative)' }
  };

  /* ---------------- Community graph (mock aggregates, k >= 10) ---------------- */
  I.K_MIN = 10;
  I.COMMUNITY = [
    { id: 'c1', codes: ['HP:0002360'], cond: 'ORPHA:79269', n: 142, ageBand: '5–9', headline: '142 families logged sleep problems', points: ['Things families tried: melatonin (61%), a fixed bedtime routine (48%), a weighted blanket (22%)', '37% were referred to a sleep clinic; the typical wait was about 19 weeks'] },
    { id: 'c2', codes: ['HP:0001250'], cond: 'ORPHA:79269', n: 64, ageBand: '5–9', headline: '64 families logged possible seizures', points: ['Most had an EEG within 8 weeks of first mentioning it', 'Families said a written seizure plan for school helped most'] },
    { id: 'c3', codes: ['HP:0002019'], cond: 'ORPHA:79269', n: 89, ageBand: 'all ages', headline: '89 families logged constipation', points: ['Most common next step: dietitian advice plus medicine', 'Families recommend a simple poo diary to bring to clinic'] },
    { id: 'c4', codes: ['HP:0000752'], cond: 'ORPHA:79269', n: 118, ageBand: '5–9', headline: '118 families logged hyperactivity', points: ['Safe-space equipment and sensory toys were the most-shared tips', 'Many asked for an OT home assessment'] },
    { id: 'c5', codes: ['HP:0001252', 'HP:0001263'], cond: 'UNDIAGNOSED', n: 203, ageBand: '0–4', headline: '203 families logged low muscle tone with developmental delay', points: ['Most were next referred to clinical genetics', 'The typical wait for a genome result was about 26 weeks'] },
    { id: 'c6', codes: ['HP:0011968'], cond: 'UNDIAGNOSED', n: 7, ageBand: '0–4', headline: 'Feeding difficulties', points: [] },
    { id: 'c7', codes: ['HP:0001251'], cond: 'UNDIAGNOSED', n: 31, ageBand: '0–4', headline: '31 families logged wobbly movements (ataxia)', points: ['Most had an MRI scan within 3 months', 'Physiotherapy was the most common next referral'] }
  ];
  I.COMMUNITY_LABEL = 'Reported by families, not clinically verified';

  /* ---------------- Public graph extras (illustrative, verify before real use) ---------------- */
  // broad > specific symptom families (HPO-style)
  I.SYMPTOM_TREE = [
    { id: 'Language and communication', kids: ['HP:0000750'] },
    { id: 'Development', kids: ['HP:0001263', 'HP:0001270', 'HP:0002376'] },
    { id: 'Behaviour', kids: ['HP:0000752'] },
    { id: 'Sleep', kids: ['HP:0002360'] },
    { id: 'Hearing and ears', kids: ['HP:0000365', 'HP:0000403'] },
    { id: 'Nervous system and movement', kids: ['HP:0001250', 'HP:0001251', 'HP:0001288', 'HP:0001252'] },
    { id: 'Digestion and growth', kids: ['HP:0002019', 'HP:0011968', 'HP:0001824'] },
    { id: 'Face and eyes', kids: ['HP:0000280', 'HP:0000486'] }
  ];
  // which symptoms are recognised features of which conditions
  I.FEATURES = {
    'ORPHA:79269': ['HP:0000750', 'HP:0000752', 'HP:0002360', 'HP:0000365', 'HP:0000403', 'HP:0000280', 'HP:0002376', 'HP:0001250', 'HP:0002019', 'HP:0001288'],
    'ORPHA:228349': ['HP:0001250', 'HP:0000750', 'HP:0001251', 'HP:0002376'],
    'ORPHA:778': ['HP:0002376', 'HP:0000750', 'HP:0001250', 'HP:0002360', 'HP:0001288'],
    'ORPHA:98896': ['HP:0001270', 'HP:0001288'],
    'ORPHA:72': ['HP:0001263', 'HP:0000750', 'HP:0001250', 'HP:0002360', 'HP:0000752', 'HP:0001251'],
    UNDIAGNOSED: ['HP:0001263', 'HP:0001252', 'HP:0011968']
  };
  I.SUBTYPES = {
    'ORPHA:79269': { family: 'Sanfilippo syndrome (MPS III)', types: [['A', 'SGSH'], ['B', 'NAGLU'], ['C', 'HGSNAT'], ['D', 'GNS']] },
    'ORPHA:228349': { genes: ['TPP1'] }, 'ORPHA:778': { genes: ['MECP2'] }, 'ORPHA:98896': { genes: ['DMD'] }, 'ORPHA:72': { genes: ['UBE3A'] }
  };
  // a typical route through services; conditions join it where their specialist step sits
  I.PATHWAY = [
    { id: 'gp', label: 'GP', next: ['paeds'] },
    { id: 'paeds', label: 'Paediatrician', next: ['genetics', 'neuro'] },
    { id: 'genetics', label: 'Clinical genetics', next: ['genome', 'specialist'] },
    { id: 'neuro', label: 'Paediatric neurology', next: ['specialist'] },
    { id: 'genome', label: 'Genome sequencing (NHS GMS)', next: ['specialist'] },
    { id: 'specialist', label: 'Specialist centre', next: [] }
  ];
  I.CONDITION_STEP = { 'ORPHA:79269': 'specialist', 'ORPHA:228349': 'neuro', 'ORPHA:778': 'genetics', 'ORPHA:98896': 'specialist', 'ORPHA:72': 'genetics', UNDIAGNOSED: 'genome' };
  I.NETWORKS = [{ id: 'rdcn', name: 'NHS rare disease collaborative network (illustrative)', covers: ['ORPHA:79269', 'ORPHA:228349', 'ORPHA:778', 'ORPHA:98896', 'ORPHA:72', 'UNDIAGNOSED'] }];
  I.PUBLIC_UPDATED = '2026-11-01';

  // community cohort facets (mock aggregates, k >= 10)
  I.COHORT_FACETS = {
    c1: { journey: 'Median 14 months from first sleep concern to sleep clinic', helped: ['Visual timetables at bedtime', 'Blackout blinds and a fixed routine'], trials: 'Families in trials said sleep diaries were useful at study visits', mentors: 9 },
    c2: { journey: 'Most were referred to neurology within 2 months', helped: ['A written seizure plan for school'], trials: null, mentors: 5 },
    c3: { journey: 'Usually managed by GP and dietitian', helped: ['A simple poo diary to bring to clinic'], trials: null, mentors: 4 },
    c4: { journey: 'Often first noticed at nursery, age 2 to 4', helped: ['Safe-space beds and sensory toys', 'Asking for an OT home visit'], trials: 'Some found study travel days hard; quiet rooms helped', mentors: 8 },
    c5: { journey: 'Median 2.1 years to a genetic answer; most next referred to clinical genetics', helped: ['Asking for genome re-analysis each year', 'SWAN UK coffee mornings'], trials: 'GENOME-NEXT families said results came through genetics, not the study', mentors: 12 },
    c7: { journey: 'Most had an MRI within 3 months', helped: ['Physiotherapy exercises at home'], trials: null, mentors: 3 }
  };

  /* ---------------- Family chats (illustrative, moderated; double opt-in for 1:1) ---------------- */
  I.CHAT_ROOMS = [
    { id: 'r-sleep', cond: 'ORPHA:79269', cohort: 'c1', title: 'Sleep, MPS III, ages 5 to 9', host: 'mps', members: 142,
      msgs: [
        { who: 'Parent of a 6-year-old', t: '2026-12-03 21:40', text: 'Week three of the new bedtime routine. Two full nights this week, which feels like a miracle.' },
        { who: 'Parent of an 8-year-old', t: '2026-12-03 22:05', text: 'The visual timetable made the biggest difference for us. We printed photos of each step.' },
        { who: 'Moderator · MPS Society', t: '2026-12-04 08:12', text: 'Reminder: please check any medicine change with your own team first. Our sleep factsheet is pinned.', mod: true }
      ] },
    { id: 'r-trials', cond: 'ORPHA:79269', title: 'When a study ends', host: 'mps', members: 37,
      msgs: [
        { who: 'Parent of a 9-year-old', t: '2026-11-29 19:10', text: 'Our study closed early. The thing that helped most was knowing which nurse to call the next morning.' },
        { who: 'Parent of a 7-year-old', t: '2026-11-30 07:55', text: 'Did your safety visits carry on after it closed?' },
        { who: 'Parent of a 9-year-old', t: '2026-11-30 08:20', text: 'Yes, at the same hospital. Ask for it to be written into the plan.' }
      ] },
    { id: 'r-genome', cond: 'UNDIAGNOSED', cohort: 'c5', title: 'Waiting for genome results', host: 'swan', members: 203,
      msgs: [
        { who: 'Parent of a 3-year-old', t: '2026-12-02 20:30', text: 'Seven months now. Does anyone know if you can ask how far along it is?' },
        { who: 'Parent of a 4-year-old', t: '2026-12-02 21:02', text: 'Our genetic counsellor gave us an update when we emailed. Worth asking.' },
        { who: 'Moderator · SWAN UK', t: '2026-12-03 09:00', text: 'Coffee morning (online) this Thursday at 10. No diagnosis needed to join.', mod: true }
      ] },
    { id: 'r-feeding', cond: 'UNDIAGNOSED', title: 'Feeding and low muscle tone, ages 0 to 4', host: 'swan', members: 58,
      msgs: [
        { who: 'Parent of a 2-year-old', t: '2026-12-01 13:15', text: 'Thickened drinks have made mealtimes so much calmer here too.' },
        { who: 'Parent of a 4-year-old', t: '2026-12-01 14:40', text: 'A supportive seat from the OT helped with posture at meals.' }
      ] }
  ];
  /* Families who opted in to be found (anonymous until both say yes) */
  I.FAMILY_DIRECTORY = [
    { id: 'fm', cond: 'ORPHA:79269', who: 'Family M.', child: 'Child aged 9', detail: 'Gene therapy study closed early in 2024; went through a handover.', matchedOn: ['Same condition', 'Trial experience'], mentor: true },
    { id: 'fk', cond: 'ORPHA:79269', who: 'Family K.', child: 'Child aged 6', detail: 'Found a sleep routine that works; happy to talk bedtime.', matchedOn: ['Same condition', 'Sleep'] },
    { id: 'fp', cond: 'ORPHA:79269', who: 'Family P.', child: 'Child aged 11', detail: 'Moved to a specialist school last year.', matchedOn: ['Same condition', 'School'] },
    { id: 'fr', cond: 'UNDIAGNOSED', who: 'Family R.', child: 'Child aged 4', detail: 'Waited 8 months for a genome result.', matchedOn: ['No diagnosis yet', 'Similar symptoms'], mentor: true },
    { id: 'fa', cond: 'UNDIAGNOSED', who: 'Family A.', child: 'Child aged 2', detail: 'Feeding tube for a year, now eating by mouth.', matchedOn: ['No diagnosis yet', 'Feeding'] },
    { id: 'fj', cond: 'UNDIAGNOSED', who: 'Family J.', child: 'Child aged 5', detail: 'Got an answer from genome re-analysis.', matchedOn: ['Genome testing'] }
  ];
  /* New research (fictional articles for the demo). Pilot: pulled weekly from PubMed / Europe PMC by condition, HPO and trial ID,
     summarised by an AI model from the abstract only, then matched to each child's knowledge graph. */
  I.RESEARCH = [
    { id: 'rs1', date: '2026-11-28', title: 'Sleep patterns and response to melatonin in children with MPS IIIA: a multicentre cohort', journal: 'Journal of Inherited Metabolic Disease (fictional entry)', design: 'Cohort study · 212 children · 9 UK and EU centres', conds: ['ORPHA:79269'], codes: ['HP:0002360'], meds: ['Melatonin'], refs: ['Sleep clinic'],
      summary: 'Most children with Sanfilippo type A in this study had broken sleep, usually from about age 4. Melatonin helped them fall asleep in about half of children, but helped less with waking in the night. Children seen by a sleep clinic early had fewer nights with long waking.',
      findings: ['Night waking was reported for 8 in 10 children.', 'Melatonin shortened the time to fall asleep for about half of children; night waking changed little.', 'An early sleep clinic review was linked to fewer long wakings, but the study cannot show cause and effect.'],
      ask: 'Is it worth chasing the sleep clinic referral, given melatonin is not helping with waking in the night?' },
    { id: 'rs2', date: '2026-11-19', title: 'Five-year follow-up after AAV gene therapy for Sanfilippo type A', journal: 'Molecular Therapy (fictional entry)', design: 'Follow-up of an early-phase study · 14 children', conds: ['ORPHA:79269'], trials: ['DEMO-0001'], tests: ['MRI brain'],
      summary: 'Researchers followed the first children who had this gene therapy for five years. Levels of the substance that builds up in MPS IIIA stayed lower in most children. Changes in development and MRI scans varied a lot between children, so it is too early to say how much it helps.',
      findings: ['Heparan sulfate in spinal fluid stayed lower in 11 of 14 children.', 'Development and MRI changes varied widely between children.', 'No new safety concerns were reported in years four and five.'],
      ask: 'How do these five-year results compare with what the HALO-3A team is seeing, and what does this mean for the MRI that is still waiting for a result?' },
    { id: 'rs3', date: '2026-11-10', title: 'Absence-type seizures in Sanfilippo syndrome: how common, and when an EEG helps', journal: 'Developmental Medicine & Child Neurology (fictional entry)', design: 'Review of records · 96 children', conds: ['ORPHA:79269'], codes: ['HP:0001250'],
      summary: 'Staring spells in children with Sanfilippo syndrome were sometimes seizures and sometimes not. A video filmed at home, taken to clinic, helped doctors decide which spells needed an EEG.',
      findings: ['About 1 in 3 children had at least one seizure by age 10.', 'Home videos changed the doctor\'s view in around 4 in 10 cases.', 'Brief staring spells were often confirmed as absence seizures on EEG.'],
      ask: 'We filmed a staring spell at home. Can we bring the video to the EEG appointment?' },
    { id: 'rs4', date: '2026-10-30', title: 'Hearing loss and ear infections in MPS III: a review', journal: 'Orphanet Journal of Rare Diseases (fictional entry)', design: 'Review of 38 studies', conds: ['ORPHA:79269'], codes: ['HP:0000365', 'HP:0000403'], tests: ['Hearing test'],
      summary: 'Hearing loss is common in MPS III and often starts with repeated ear infections and fluid in the ear. The review suggests a hearing check every year, because hearing changes can be mistaken for changes in behaviour or speech.',
      findings: ['Hearing loss was found in most children across the studies.', 'Fluid in the middle ear was the most common cause in younger children.', 'Authors suggest a yearly hearing test.'],
      ask: 'When is the next hearing test due, and should it be yearly?' },
    { id: 'rs5', date: '2026-10-02', title: 'Oral substrate reduction therapy in MPS III: phase 2 interim results', journal: 'The Lancet Child & Adolescent Health (fictional entry)', design: 'Phase 2 trial, interim · 40 children', conds: ['ORPHA:79269'], trials: ['DEMO-0003'],
      summary: 'Early results from a tablet treatment that aims to slow the build-up of the stored substance. It was mostly well tolerated. Results on development are not expected until the trial finishes.',
      findings: ['Urine heparan sulfate fell on average after 6 months.', 'Stomach upset was the most common side effect.', 'No development results yet.'],
      ask: 'Could MERIDIAN-301 be an option alongside or after HALO-3A?' },
    { id: 'rs6', date: '2026-11-25', title: 'Genome re-analysis two years on: new diagnoses in undiagnosed children', journal: 'Genetics in Medicine (fictional entry)', design: 'Cohort study · 1,200 children', conds: ['UNDIAGNOSED'], tests: ['Whole genome sequencing', 'Chromosomal microarray'], refs: ['Clinical genetics'],
      summary: 'Looking again at genome results two years later found an answer for about 1 in 10 children who had no diagnosis the first time. Most new answers came from genes discovered after the first test.',
      findings: ['About 1 in 10 children got a diagnosis on re-analysis.', 'Most new findings were in recently discovered genes.', 'Updated symptom lists from families made re-analysis more likely to succeed.'],
      ask: 'If the genome result comes back with no answer, when should it be looked at again?' },
    { id: 'rs7', date: '2026-11-05', title: 'Feeding difficulties in young children with low muscle tone: a practical review', journal: 'Archives of Disease in Childhood (fictional entry)', design: 'Review of 52 studies and guidance', conds: ['UNDIAGNOSED'], codes: ['HP:0011968', 'HP:0001252'],
      summary: 'Children with low muscle tone often find chewing and swallowing tiring. An early swallowing assessment, seating support and thickened drinks helped many families. Weight should be checked regularly.',
      findings: ['Early speech and language therapy swallow checks were recommended.', 'Supportive seating improved mealtimes in several studies.', 'Regular weight checks were advised.'],
      ask: 'Can we have a swallowing assessment and a dietitian review?' },
    { id: 'rs8', date: '2026-10-12', title: 'Eye problems in children with global developmental delay', journal: 'Eye (fictional entry)', design: 'Cohort study · 640 children', conds: ['UNDIAGNOSED'], codes: ['HP:0000486', 'HP:0001263'], refs: ['Ophthalmology'],
      summary: 'Squints and other eye problems were more common in children with developmental delay, and treating them early helped vision. The authors suggest every child with developmental delay has an eye check.',
      findings: ['Strabismus affected about 1 in 5 children.', 'Early patching or glasses improved vision.', 'An eye check is advised for every child with developmental delay.'],
      ask: 'Is there anything we should do at home before the ophthalmology appointment?' },
    { id: 'rs9', date: '2026-11-21', title: 'Hand function therapy in Rett syndrome', journal: 'Neurology (fictional entry)', design: 'Phase 2 trial · 60 girls', conds: ['ORPHA:778'], codes: [],
      summary: 'Not matched to this child: shown here only to test the filter.', findings: [], ask: '' }
  ];
  /* Care coordinators in the network (fictional) */
  I.COORDINATORS = [
    { id: 'cb', name: 'Claire Bennett', role: 'Specialist nurse, metabolic team', org: "Northbridge Children's Hospital", conds: ['ORPHA:79269'], hours: 'Mon to Fri, 9 to 5' },
    { id: 'te', name: 'Dr Tom Ellery', role: 'Consultant paediatrician', org: "Northbridge Children's Hospital", conds: ['UNDIAGNOSED'], hours: 'Via clinic secretary' },
    { id: 'rc', name: 'Rhian Cole', role: 'Rare disease care coordinator', org: 'NHS rare disease network', conds: ['ORPHA:79269', 'UNDIAGNOSED'], hours: 'Mon to Thu' },
    { id: 'sw', name: 'Sam Wright', role: 'Family support worker', org: 'SWAN UK', conds: ['UNDIAGNOSED'], hours: 'Helpline weekdays' },
    { id: 'mo', name: 'Maya Osei', role: 'Family support officer', org: 'MPS Society', conds: ['ORPHA:79269'], hours: 'Helpline weekdays' }
  ];
  I.MENTOR_THREAD = {
    lily: [{ who: 'Family M.', t: '2026-12-01 18:30', text: 'Hello Sarah. Happy to share what the handover was like when our study closed. Ask me anything.' }],
    ari: [{ who: 'Family R.', t: '2026-12-01 18:30', text: 'Hi Dev. We waited eight months for our result too. How are you both doing?' }]
  };

  /* ---------------- Families (fictional) ---------------- */
  I.FAMILIES = {
    lily: {
      id: 'lily', child: 'Lily', surname: 'Morgan', age: 7, dob: '2019-04-02', nhs: '999 123 4567 (test range)',
      carer: 'Sarah', carerRole: 'mum', initials: 'LM', gp: 'Dr Raj Patel, Elmfield Surgery',
      careLead: 'Claire Bennett', charity: 'mps',
      blurb: 'Age 7 · Sanfilippo syndrome type A · in a trial',
      allergies: 'No known drug allergies',
      communication: 'Uses around 20 words and some Makaton signs. Wears hearing aids. Loud, busy places are distressing; ear defenders help.',
      emergency: 'If a seizure lasts more than 5 minutes, call 999. Lily may not be able to say she is in pain; watch for changes in behaviour.',
      carePlan: 'Metabolic clinic every 3 months; HALO-3A study visits; melatonin at bedtime; physiotherapy referral open.',
      genes: ['SGSH'],
      priorities: ['Better sleep for Lily and the family', 'Keeping her words and signs for as long as possible', 'A clear plan if the trial stops'],
      appointments: [
        { service: 'HALO-3A', label: 'HALO-3A study visit', date: '2027-01-14', where: "Northbridge Children's Hospital" },
        { service: 'Metabolic medicine', label: 'Metabolic clinic', date: '2027-02-25', where: "Northbridge Children's Hospital" }
      ],
      notes: [
        { date: '2026-10-08', text: 'Weighted blanket helped her settle; asleep by 8:30 most nights this week.', about: ['HP:0002360'] },
        { date: '2026-11-15', text: 'Two staring spells this month (about 30 seconds). Filmed one on my phone.', about: ['HP:0001250'] }
      ],
      circle: [
        { id: 'm1', name: 'Dr Aisha Rahman', role: 'Consultant, metabolic', cats: ['diagnosis', 'symptom', 'test', 'medicine', 'referral', 'trial', 'note'] },
        { id: 'm2', name: 'Claire Bennett', role: 'Specialist nurse · care lead', cats: ['diagnosis', 'symptom', 'test', 'medicine', 'referral', 'trial', 'note'] },
        { id: 'm3', name: 'Dr Raj Patel', role: 'GP', cats: ['diagnosis', 'medicine', 'test', 'referral'] },
        { id: 'm4', name: 'Ms Lewis', role: 'School SENCo', cats: ['diagnosis'] },
        { id: 'm5', name: 'Grandma Jean', role: 'Carer', cats: ['medicine', 'note'] }
      ],
      mentor: { who: 'Family M.', detail: 'Child aged 9 with MPS IIIA. Their gene therapy study closed early in 2024; they went through a handover.', matchedOn: ['Same condition', 'Age band 5–9', 'Trial experience'] },
      docs: [
        { id: 'L1', date: '2024-03-12', title: 'Community paediatrics clinic letter', author: 'Dr Hannah Okafor', role: 'Consultant Community Paediatrician', org: 'Riverside Community Child Health (fictional)',
          text: 'Dear Dr Patel,\nI saw Lily (age 4) with her mother in the community paediatric clinic today. Mum is worried about speech delay; Lily uses around 20 single words. Nursery describe her as very active, and she is hyperactive at home. She has sleeping problems, waking several times each night. She has had recurrent ear infections over the past year.\nI have referred Lily to audiology for a hearing test. Given the combination of features, I have also referred her to clinical genetics for further assessment.\nI will review her in six months.' },
        { id: 'L2', date: '2024-09-03', title: 'Clinical genetics clinic letter', author: 'Dr Marcus Reid', role: 'Consultant Clinical Geneticist', org: "St Elm's Regional Genetics Service (fictional)",
          text: 'Dear Dr Okafor,\nThank you for referring Lily, whom I saw today in the clinical genetics clinic with both parents. Since your letter she has been seen in audiology, and her hearing test showed mild hearing loss. On examination she has coarse facial features. Her urine GAGs were raised, and the enzyme assay confirms Sanfilippo syndrome type A (MPS IIIA). Genetic testing found two variants in the SGSH gene, consistent with this diagnosis.\nI explained the diagnosis to Lily\'s parents and gave them details of the MPS Society. I have referred Lily to the metabolic team at Northbridge Children\'s Hospital.' },
        { id: 'L3', date: '2025-06-10', title: 'Metabolic clinic letter', author: 'Dr Aisha Rahman', role: 'Consultant in Paediatric Metabolic Medicine', org: "Northbridge Children's Hospital (fictional)",
          text: 'Dear Dr Patel,\nLily was seen in the metabolic clinic today with her parents and our specialist nurse Claire Bennett, who will be the family\'s main contact. We reviewed her diagnosis of Sanfilippo syndrome type A. Sleep remains difficult; I have started melatonin 2 mg at bedtime.\nWe discussed the HALO-3A gene therapy study at Northbridge, and the family would like to take part. After screening, Lily was enrolled in HALO-3A. The sponsor has provided a Continuity Plan, which sets out what happens if the study stops early.' },
        { id: 'L4', date: '2025-11-20', title: 'HALO-3A study visit letter', author: 'Dr Aisha Rahman', role: 'Consultant in Paediatric Metabolic Medicine', org: "Northbridge Children's Hospital (fictional)",
          text: 'Dear Dr Patel,\nLily attended her HALO-3A study visit today. She now wears hearing aids, which are helping. Her parents say her sleep is worse again, with long periods awake at night. I have requested a referral to the sleep clinic at Northbridge.\nAs part of the study she had an MRI scan of the brain; results are awaited and will be discussed at her next visit. Her parents have noticed some loss of words over the last two months.' }
      ],
      newDocs: [
        { id: 'L5', date: '2026-11-27', title: 'Metabolic clinic letter (new)', author: 'Dr Aisha Rahman', role: 'Consultant in Paediatric Metabolic Medicine', org: "Northbridge Children's Hospital (fictional)",
          text: 'Dear Dr Patel,\nLily was seen in the metabolic clinic today with her mother. Over the past month her parents have noticed two episodes of staring and not responding, each lasting about 30 seconds. These could be absence seizures, so I have requested an EEG. She has been constipated for several weeks; I have started Movicol, one sachet daily.\nHer walking has become unsteady and she falls more often, so I have referred her to physiotherapy. The sleep clinic referral from last year has still not been booked; I will chase this. The MRI brain from the study was reviewed and was reported as showing changes expected with her condition.\nShe continues in the HALO-3A study, and her next study visit is in January.' }
      ]
    },

    ari: {
      id: 'ari', child: 'Ari', surname: 'Hughes', age: 3, dob: '2023-05-19', nhs: '999 765 4321 (test range)',
      carer: 'Dev', carerRole: 'dad', initials: 'AH', gp: 'Dr Laura Chen, Elmfield Surgery',
      careLead: 'Dr Tom Ellery', charity: 'swan',
      blurb: 'Age 3 · no diagnosis yet · waiting for genome result',
      allergies: 'No known drug allergies',
      communication: 'Uses a few words, pointing and gestures. Responds well to songs and routine.',
      emergency: 'Ari tires quickly with feeding. If he is unusually sleepy or not feeding, contact the GP or 111.',
      carePlan: 'Awaiting genome result; ophthalmology booked; MRI booked; dietitian and physiotherapy referrals open.',
      genes: [],
      priorities: ['Getting the genome result', 'Feeding and weight gain', 'Support while there is no diagnosis'],
      appointments: [
        { service: 'Ophthalmology', label: 'Eye clinic', date: '2026-12-18', where: "Northbridge Children's Hospital" }
      ],
      notes: [{ date: '2026-09-02', text: 'Thickened drinks make mealtimes calmer. Fewer coughing episodes.', about: ['HP:0011968'] }],
      circle: [
        { id: 'm1', name: 'Dr Tom Ellery', role: 'Consultant paediatrician · care lead', cats: ['symptom', 'test', 'medicine', 'referral', 'trial', 'note'] },
        { id: 'm2', name: 'Dr Laura Chen', role: 'GP', cats: ['symptom', 'test', 'referral'] },
        { id: 'm3', name: 'Little Acorns Nursery', role: 'Nursery key worker', cats: [] }
      ],
      mentor: { who: 'Family R.', detail: 'Child aged 4, undiagnosed, low muscle tone and feeding difficulties. Waited 8 months for a genome result.', matchedOn: ['No diagnosis yet', 'Age band 0–4', 'Similar symptoms'] },
      docs: [
        { id: 'A1', date: '2025-08-14', title: 'GP referral letter', author: 'Dr Laura Chen', role: 'GP', org: 'Elmfield Surgery (fictional)',
          text: 'Dear Paediatric team,\nI would be grateful if you could see Ari, aged 2, who has low muscle tone and feeding difficulties. His parents report that he is not yet walking and has only a few words. I have referred Ari to general paediatrics for assessment.' },
        { id: 'A2', date: '2026-01-22', title: 'General paediatrics clinic letter', author: 'Dr Tom Ellery', role: 'Consultant Paediatrician', org: "Northbridge Children's Hospital (fictional)",
          text: 'Dear Dr Chen,\nI saw Ari in the general paediatrics clinic today with his father. Ari has global developmental delay, with low muscle tone. I noticed a squint. A chromosomal microarray was normal.\nWe discussed whether there may be a genetic cause, and I have referred Ari to clinical genetics. I have also referred him to ophthalmology about the squint; an appointment has been booked for December.' },
        { id: 'A3', date: '2026-06-30', title: 'Clinical genetics clinic letter', author: 'Dr Marcus Reid', role: 'Consultant Clinical Geneticist', org: "St Elm's Regional Genetics Service (fictional)",
          text: 'Dear Dr Ellery,\nThank you for referring Ari, whom I saw today in the clinical genetics clinic with both parents. No single diagnosis explains his features at this stage. With consent, we have sent whole genome sequencing through the NHS Genomic Medicine Service; the result is awaited and usually takes several months. I have given the family information about SWAN UK.' }
      ],
      newDocs: [
        { id: 'A4', date: '2026-11-30', title: 'Paediatric neurology clinic letter (new)', author: 'Dr Priya Nair', role: 'Consultant Paediatric Neurologist', org: "Northbridge Children's Hospital (fictional)",
          text: 'Dear Dr Ellery,\nI saw Ari in the paediatric neurology clinic today. His parents describe him as wobbly when he walks, and his movements look ataxic. He still has feeding difficulties and is losing weight slowly.\nI have requested an MRI scan of the brain, which has been booked for January. I have referred him to the dietitian and to physiotherapy. His whole genome sequencing result is still awaited; I have written to the genetics team to ask for an update.' }
      ]
    }
  };
})(window.ITHA);
