/** Common names for each country, mixed freely. Any match with a real person is a coincidence. */
const lists: Record<string, [firstNames: string, lastNames: string]> = {
  US: [
    'James Mary Robert Linda Michael Susan David Karen Daniel Nancy Mark Lisa Paul Emily Kevin Laura Brian Amy Jason Megan',
    'Smith Johnson Williams Brown Jones Garcia Miller Davis Martinez Lopez Wilson Anderson Taylor Moore Jackson White Harris Clark Lewis Walker',
  ],
  IN: [
    'Aarav Priya Rahul Ananya Vikram Kavya Arjun Neha Rohan Divya Amit Pooja Sanjay Sneha Karan Meera Nikhil Ritu Suresh Lakshmi',
    'Sharma Patel Singh Kumar Gupta Reddy Iyer Nair Mehta Joshi Verma Rao Das Shah Kapoor Menon Mishra Pillai Bose Chopra',
  ],
  GB: [
    'Oliver Amelia George Isla Harry Ava Jack Grace Thomas Sophie William Lucy Charlie Alice Henry Ruby Edward Poppy Samuel Hannah',
    'Smith Jones Taylor Brown Williams Wilson Davies Evans Thomas Roberts Walker Wright Robinson Thompson Hughes Green Hall Wood Clarke Turner',
  ],
  DE: [
    'Lukas Anna Felix Lena Jonas Marie Paul Laura Maximilian Julia Leon Sarah Jürgen Katharina Stefan Sabine Tobias Nina Florian Claudia',
    'Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Koch Bauer Richter Klein Wolf Schröder Neumann Braun Krüger Lange',
  ],
  CA: [
    'Liam Olivia Noah Emma Ethan Chloe Logan Sophia Lucas Abigail Owen Claire Nathan Madison Gabriel Hailey Ryan Zoe Dylan Leah',
    'Tremblay Martin Roy Wilson MacDonald Gagnon Johnson Campbell Anderson Chan Wong Singh Reid Morin Fraser Scott Murphy Bouchard Stewart Ross',
  ],
  FR: [
    'Louis Camille Hugo Léa Jules Manon Arthur Chloé Antoine Sarah Pierre Inès Nicolas Julie Thomas Claire François Zoé Mathieu Margaux',
    'Martin Bernard Dubois Thomas Robert Richard Petit Durand Leroy Moreau Simon Laurent Lefebvre Michel Garnier Bertrand Roux Vincent Fournier Morel',
  ],
  JP: [
    'Haruto Yui Sota Aoi Yuto Hina Ren Sakura Kaito Mei Takumi Rin Daiki Yuna Kenta Misaki Ryo Nanami Shota Ayaka',
    'Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Mori',
  ],
  SG: [
    'Wei Hui Jun Mei Jia Ling Kai Xin Zhi Yan Ahmad Nurul Farid Siti Ravi Deepa Arun Shanti Marcus Rachel',
    'Tan Lim Lee Ng Ong Wong Goh Chua Chan Koh Teo Ang Yeo Tay Ho Low Rahman Ismail Pillai Krishnan',
  ],
}

export function namesFor(countryCode: string) {
  const [firstNames, lastNames] = lists[countryCode]!

  return { firstNames: firstNames.split(' '), lastNames: lastNames.split(' ') }
}
