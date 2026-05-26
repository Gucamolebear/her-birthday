import type { QuizQuestion } from '../types';

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // Signs
  {
    id: 'q1',
    stateCode: 'all',
    category: 'signs',
    difficulty: 'easy',
    question: 'What does an octagonal (8-sided) red sign mean?',
    options: ['Yield', 'Stop', 'Do Not Enter', 'Wrong Way'],
    correctIndex: 1,
    explanation: 'A red octagonal sign always means STOP. You must come to a complete stop at the stop line.',
  },
  {
    id: 'q2',
    stateCode: 'all',
    category: 'signs',
    difficulty: 'easy',
    question: 'What does a yellow diamond-shaped sign indicate?',
    options: ['School zone', 'Warning', 'Construction zone', 'Speed limit'],
    correctIndex: 1,
    explanation: 'Yellow diamond signs are warning signs. They alert drivers to potential hazards ahead.',
  },
  {
    id: 'q3',
    stateCode: 'all',
    category: 'signs',
    difficulty: 'medium',
    question: 'A triangular sign with a red border and white interior means:',
    options: ['Stop', 'Yield', 'Speed limit 30', 'No parking'],
    correctIndex: 1,
    explanation: 'The yield sign is triangular with a red border. You must slow down and give the right-of-way to other traffic.',
  },
  {
    id: 'q4',
    stateCode: 'all',
    category: 'signs',
    difficulty: 'medium',
    question: 'What does a "Do Not Enter" sign look like?',
    options: ['Red circle with white X', 'Red square with white bar', 'Red circle with white horizontal bar', 'Orange triangle'],
    correctIndex: 2,
    explanation: 'The "Do Not Enter" sign has a white horizontal bar on a red background. Never drive past this sign.',
  },

  // Rules of the Road
  {
    id: 'q5',
    stateCode: 'all',
    category: 'rules',
    difficulty: 'easy',
    question: 'When approaching a yellow traffic light, you should:',
    options: ['Speed up to get through', 'Stop if it is safe to do so', 'Maintain your speed', 'Honk your horn'],
    correctIndex: 1,
    explanation: 'A yellow light means the signal is about to turn red. Stop if it is safe; only proceed if you cannot stop safely.',
  },
  {
    id: 'q6',
    stateCode: 'all',
    category: 'rules',
    difficulty: 'easy',
    question: 'What is the legal blood alcohol concentration (BAC) limit for drivers under 21?',
    options: ['0.08%', '0.04%', '0.02%', '0.00%'],
    correctIndex: 2,
    explanation: 'In most states, drivers under 21 are subject to zero-tolerance laws. A BAC of 0.02% or higher results in DUI charges.',
  },
  {
    id: 'q7',
    stateCode: 'all',
    category: 'rules',
    difficulty: 'medium',
    question: 'At an uncontrolled intersection, who has the right of way?',
    options: ['The faster driver', 'The driver on the left', 'The driver who arrived first', 'The driver on the right-hand road'],
    correctIndex: 2,
    explanation: 'The driver who arrives at an uncontrolled intersection first has the right of way. If simultaneous arrival, yield to the driver on your right.',
  },
  {
    id: 'q8',
    stateCode: 'all',
    category: 'rules',
    difficulty: 'hard',
    question: 'When is it legal to pass another vehicle on the right?',
    options: [
      'When the vehicle ahead is turning left',
      'Whenever it is convenient',
      'On a two-lane road if there is room',
      'Only on a highway',
    ],
    correctIndex: 0,
    explanation: 'You may pass on the right when the vehicle ahead is making a left turn and there is adequate road space to do so safely.',
  },

  // Safety
  {
    id: 'q9',
    stateCode: 'all',
    category: 'safety',
    difficulty: 'easy',
    question: 'How far should you stay behind a large truck or bus at highway speeds?',
    options: ['1-2 seconds', '2-3 seconds', '4-6 seconds', '10 seconds'],
    correctIndex: 2,
    explanation: 'Follow large vehicles at a 4-6 second following distance. Their blind spots are larger and they take longer to stop.',
  },
  {
    id: 'q10',
    stateCode: 'all',
    category: 'safety',
    difficulty: 'easy',
    question: 'What should you do if your brakes fail while driving?',
    options: [
      'Immediately turn off the engine',
      'Pump the brakes, downshift, and use the emergency brake gradually',
      'Open the door and jump out',
      'Steer into a guardrail',
    ],
    correctIndex: 1,
    explanation: 'Pump the brakes to build pressure, downshift to slow the engine, then gradually apply the emergency/parking brake.',
  },
  {
    id: 'q11',
    stateCode: 'all',
    category: 'safety',
    difficulty: 'medium',
    question: 'What is the "three-second rule" in driving?',
    options: [
      'Wait 3 seconds at a stop sign',
      'Keep 3 seconds of following distance behind the car ahead',
      'Check mirrors every 3 seconds',
      'Signal 3 seconds before turning',
    ],
    correctIndex: 1,
    explanation: 'The three-second rule is the minimum following distance. Choose a fixed point; the car ahead should pass it 3 seconds before you do.',
  },

  // Right of Way
  {
    id: 'q12',
    stateCode: 'all',
    category: 'right_of_way',
    difficulty: 'easy',
    question: 'Who has the right of way at a four-way stop when multiple cars arrive at the same time?',
    options: ['The largest vehicle', 'The vehicle on your right', 'The vehicle on your left', 'The vehicle going straight'],
    correctIndex: 1,
    explanation: 'At a four-way stop with simultaneous arrivals, yield to the vehicle on your right.',
  },
  {
    id: 'q13',
    stateCode: 'all',
    category: 'right_of_way',
    difficulty: 'medium',
    question: 'When must you yield to pedestrians?',
    options: [
      'Only at marked crosswalks',
      'Only when a walk signal is lit',
      'At all crosswalks, marked or unmarked, and whenever pedestrians are in the road',
      'Never — pedestrians must wait for traffic',
    ],
    correctIndex: 2,
    explanation: 'Drivers must yield to pedestrians at all crosswalks — both marked and unmarked. Any intersection corner is an unmarked crosswalk.',
  },

  // Parking
  {
    id: 'q14',
    stateCode: 'all',
    category: 'parking',
    difficulty: 'easy',
    question: 'How far must you park from a fire hydrant?',
    options: ['5 feet', '10 feet', '15 feet', '25 feet'],
    correctIndex: 2,
    explanation: 'You must park at least 15 feet from a fire hydrant to allow emergency vehicle access.',
  },
  {
    id: 'q15',
    stateCode: 'all',
    category: 'parking',
    difficulty: 'medium',
    question: 'When parallel parking uphill with a curb, which way should you turn your wheels?',
    options: ['Straight', 'Away from the curb', 'Toward the curb', 'It does not matter'],
    correctIndex: 1,
    explanation: 'When parking uphill with a curb, turn wheels AWAY from the curb. If brakes fail, the car rolls into the curb and stops.',
  },

  // Highway
  {
    id: 'q16',
    stateCode: 'all',
    category: 'highway',
    difficulty: 'easy',
    question: 'What is the proper way to merge onto a highway?',
    options: [
      'Stop at the end of the ramp and wait for a gap',
      'Accelerate to match highway speed in the acceleration lane, then merge',
      'Merge immediately regardless of speed',
      'Slow down and wait for a break in traffic',
    ],
    correctIndex: 1,
    explanation: 'Use the acceleration lane to match highway speed. Merge smoothly into a gap in traffic.',
  },
  {
    id: 'q17',
    stateCode: 'all',
    category: 'highway',
    difficulty: 'medium',
    question: 'On a multi-lane highway, which lane should you use for normal driving?',
    options: ['The leftmost lane', 'Any lane you prefer', 'The right lane, except when passing', 'The center lane'],
    correctIndex: 2,
    explanation: 'Keep right except to pass. The left lane is for passing only. Use the right lane for normal travel.',
  },

  // Alcohol
  {
    id: 'q18',
    stateCode: 'all',
    category: 'alcohol',
    difficulty: 'easy',
    question: 'How long does alcohol stay in your system after drinking?',
    options: ['30 minutes', '1 hour per drink', 'Your body processes about 1 drink per hour', '3-4 hours no matter what'],
    correctIndex: 2,
    explanation: 'Your body metabolizes approximately one standard drink per hour. Coffee, food, and water do not speed up this process.',
  },

  // Emergencies
  {
    id: 'q19',
    stateCode: 'all',
    category: 'emergencies',
    difficulty: 'medium',
    question: 'What should you do if a tire blows out while driving?',
    options: [
      'Slam on the brakes immediately',
      'Steer sharply in the opposite direction',
      'Firmly grip the wheel, maintain direction, and gently brake',
      'Turn off the engine immediately',
    ],
    correctIndex: 2,
    explanation: 'Grip the wheel firmly, maintain your course, ease off the gas, and brake gently. Sudden braking can cause loss of control.',
  },
  {
    id: 'q20',
    stateCode: 'all',
    category: 'emergencies',
    difficulty: 'hard',
    question: 'If your accelerator sticks, you should:',
    options: [
      'Pump the brakes rapidly',
      'Shift into reverse to stop the engine',
      'Shift to neutral, steer to safety, and turn off the engine',
      'Open the door and drag your foot',
    ],
    correctIndex: 2,
    explanation: 'Shift to neutral to cut power to the wheels, steer to a safe area, and turn off the ignition when safe to do so.',
  },

  // Speed Limits
  {
    id: 'q21',
    stateCode: 'all',
    category: 'speed_limits',
    difficulty: 'easy',
    question: 'What is the typical speed limit in a school zone when children are present?',
    options: ['10-15 mph', '20-25 mph', '30 mph', '35 mph'],
    correctIndex: 1,
    explanation: 'School zones typically have a 15-25 mph speed limit when children are present or the school zone lights are flashing.',
  },
  {
    id: 'q22',
    stateCode: 'all',
    category: 'speed_limits',
    difficulty: 'medium',
    question: 'Even if you are driving at the posted speed limit, you can still be cited for:',
    options: [
      'Nothing — the speed limit is always legal',
      'Driving too fast for road conditions',
      'Going with the flow of traffic',
      'Highway driving',
    ],
    correctIndex: 1,
    explanation: 'Speed limits are maximums under ideal conditions. In rain, fog, ice, or heavy traffic, you must reduce speed for conditions.',
  },

  // Pedestrians
  {
    id: 'q23',
    stateCode: 'all',
    category: 'pedestrians',
    difficulty: 'easy',
    question: 'When approaching a school bus with flashing red lights and a stop arm extended, you must:',
    options: [
      'Slow to 15 mph and proceed carefully',
      'Stop on both sides of the road until the lights stop flashing',
      'Only stop if on the same side of the road',
      'Honk to warn children',
    ],
    correctIndex: 1,
    explanation: 'In most states, all traffic in both directions must stop for a school bus with red lights flashing, except on divided highways.',
  },
  {
    id: 'q24',
    stateCode: 'all',
    category: 'pedestrians',
    difficulty: 'medium',
    question: 'When must you yield to a blind pedestrian using a white cane or guide dog?',
    options: [
      'Only at crosswalks',
      'Only if they step off the curb',
      'At all times, even if they are not in a crosswalk',
      'Only if they are already halfway across',
    ],
    correctIndex: 2,
    explanation: 'Visually impaired pedestrians using a white cane or guide dog have absolute right of way at all times and locations.',
  },
];

export function getQuestionsByCategory(category: string, stateCode = 'all'): QuizQuestion[] {
  return QUIZ_QUESTIONS.filter(
    q => q.category === category && (q.stateCode === 'all' || q.stateCode === stateCode),
  );
}

export function getRandomQuestions(count: number, stateCode = 'all'): QuizQuestion[] {
  const pool = QUIZ_QUESTIONS.filter(q => q.stateCode === 'all' || q.stateCode === stateCode);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function getMockExamQuestions(stateCode = 'all'): QuizQuestion[] {
  return getRandomQuestions(25, stateCode);
}
