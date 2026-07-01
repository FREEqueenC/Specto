export interface Question {
  id: string;
  aspectId: string;
  text: string;
}

export const CHILD_QUESTIONS: Question[] = [
  { id: 'c1', aspectId: 'social', text: 'Does the child often have difficulty understanding jokes, sarcasm, or unspoken social rules?' },
  { id: 'c2', aspectId: 'social', text: 'Does the child struggle to take turns in a conversation or tend to talk "at" people?' },
  { id: 'c3', aspectId: 'sensory', text: 'Is the child unusually sensitive to loud noises, bright lights, or certain textures?' },
  { id: 'c4', aspectId: 'sensory', text: 'Does the child actively seek out certain sensory inputs (e.g., spinning, touching specific fabrics)?' },
  { id: 'c5', aspectId: 'routine', text: 'Does the child become very upset if their daily routine is changed unexpectedly?' },
  { id: 'c6', aspectId: 'routine', text: 'Does the child insist on doing things in exactly the same way every time?' },
  { id: 'c7', aspectId: 'interests', text: 'Does the child have an intense, specialized interest in a specific topic?' },
  { id: 'c8', aspectId: 'interests', text: 'Does the child focus on small details of toys rather than playing with them in the expected way?' },
  { id: 'c9', aspectId: 'repetitive', text: 'Does the child frequently flap their hands, rock, or spin in circles?' },
  { id: 'c10', aspectId: 'repetitive', text: 'Does the child repeat words or phrases over and over (echolalia)?' },
  { id: 'c11', aspectId: 'executive', text: 'Does the child have difficulty organizing tasks, activities, or belongings?' },
  { id: 'c12', aspectId: 'executive', text: 'Does the child struggle to transition from one activity to another?' },
  { id: 'c13', aspectId: 'regulation', text: 'Does the child experience intense meltdowns or shutdowns when overwhelmed?' },
  { id: 'c14', aspectId: 'regulation', text: 'Does the child have difficulty calming down once upset or frustrated?' },
  { id: 'c15', aspectId: 'perception', text: 'Does the child notice tiny details that others usually miss?' },
  { id: 'c16', aspectId: 'perception', text: 'Can the child focus intensely on a task they enjoy, losing track of time or surroundings?' },
];

export const TEEN_QUESTIONS: Question[] = [
  { id: 't1', aspectId: 'social', text: 'I find it hard to know what to say in social situations or struggle with small talk.' },
  { id: 't2', aspectId: 'social', text: 'People sometimes tell me I am being rude or blunt, even when I do not mean to be.' },
  { id: 't3', aspectId: 'sensory', text: 'I get overwhelmed by places with a lot of noise, bright lights, or strong smells.' },
  { id: 't4', aspectId: 'sensory', text: 'I am very particular about the texture of the clothes I wear or the food I eat.' },
  { id: 't5', aspectId: 'routine', text: 'I feel anxious or upset if my daily schedule or plans are disrupted.' },
  { id: 't6', aspectId: 'routine', text: 'I prefer to do things in a specific order or travel the exact same route.' },
  { id: 't7', aspectId: 'interests', text: 'I can talk for hours about my favorite subject, even if others seem uninterested.' },
  { id: 't8', aspectId: 'interests', text: 'I spend almost all my free time focused on a specific hobby or interest.' },
  { id: 't9', aspectId: 'repetitive', text: 'I have specific physical movements (like pacing, rocking, or hand flapping) that help me feel calm.' },
  { id: 't10', aspectId: 'repetitive', text: 'I like to arrange my belongings in a very specific order or pattern.' },
  { id: 't11', aspectId: 'executive', text: 'I struggle with planning multi-step projects for school or keeping track of deadlines.' },
  { id: 't12', aspectId: 'executive', text: 'It is very hard for me to switch my attention from one task to a completely different one.' },
  { id: 't13', aspectId: 'regulation', text: 'My emotions sometimes feel too big to handle, leading to meltdowns or shutting down.' },
  { id: 't14', aspectId: 'regulation', text: 'When I get stressed, I tend to withdraw and become unable to communicate.' },
  { id: 't15', aspectId: 'perception', text: 'I often notice small sounds or visual details that other people do not see or hear.' },
  { id: 't16', aspectId: 'perception', text: 'I have a very strong memory for facts or details related to things I care about.' },
];

export const ADULT_QUESTIONS: Question[] = [
  { id: 'a1', aspectId: 'social', text: 'I frequently find it difficult to read between the lines or understand unspoken social rules.' },
  { id: 'a2', aspectId: 'social', text: 'I often mask or hide my true reactions to fit in socially, which leaves me exhausted.' },
  { id: 'a3', aspectId: 'sensory', text: 'Sensory environments (like busy supermarkets or open-plan offices) drain my energy quickly.' },
  { id: 'a4', aspectId: 'sensory', text: 'I am highly sensitive to the way certain fabrics feel or to specific background noises.' },
  { id: 'a5', aspectId: 'routine', text: 'I rely heavily on routines and feel significant distress when plans change unexpectedly.' },
  { id: 'a6', aspectId: 'routine', text: 'I prefer to eat the same foods or do things in the exact same sequence every day.' },
  { id: 'a7', aspectId: 'interests', text: 'I have deep, focused passions that I research exhaustively.' },
  { id: 'a8', aspectId: 'interests', text: 'I often prefer spending time engaging with my special interests over socializing.' },
  { id: 'a9', aspectId: 'repetitive', text: 'I use repetitive movements (stimming) to help regulate my focus or emotions.' },
  { id: 'a10', aspectId: 'repetitive', text: 'I feel a strong need to repeat certain actions or phrases until they feel "right".' },
  { id: 'a11', aspectId: 'executive', text: 'I find it challenging to initiate tasks, even ones I want to do (executive dysfunction).' },
  { id: 'a12', aspectId: 'executive', text: 'Organizing complex, multi-step tasks in my daily life or work is a struggle.' },
  { id: 'a13', aspectId: 'regulation', text: 'I experience autistic burnout or shutdowns after periods of high stress or socializing.' },
  { id: 'a14', aspectId: 'regulation', text: 'It can be very difficult for me to identify or describe the emotions I am feeling (alexithymia).' },
  { id: 'a15', aspectId: 'perception', text: 'I tend to process information from the bottom up, noticing details before seeing the big picture.' },
  { id: 'a16', aspectId: 'perception', text: 'I can enter a state of hyperfocus where I lose track of time and my surroundings completely.' },
];
