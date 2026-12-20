// Spotify catalog entries matched by song and artist. Years follow the original game answers.
// YouTube IDs are used only in the separate YouTube mode.
export const starterSongs = [
  ['Never Gonna Give You Up', 'Rick Astley', 1987, '4PTG3Z6ehGkBFwjybzWkR8', 'dQw4w9WgXcQ'],
  ['Take On Me', 'a-ha', 1985, '2WfaOiMkCvy7F5fcp2zZ8L', 'djV11Xbc914'],
  ['Bohemian Rhapsody', 'Queen', 1975, '2JiDi0qAXsPwhPqA2qaKGt', 'fJ9rUzIMcZQ'],
  ['Dancing Queen', 'ABBA', 1976, '0GjEhVFGZW8afUYGChu3Rr', 'xFrGuyw1V8s'],
  ['September', 'Earth, Wind & Fire', 1978, '2grjqo0Frpf2okIBiifQKs', 'Gs069dndIYk'],
  ['Stayin’ Alive', 'Bee Gees', 1977, '7qK3JFriCqLorQivsJYG2X', 'I_izvAbhExY'],
  ['Billie Jean', 'Michael Jackson', 1982, '7J1uxwnxfQLu4APicE5Rnj', 'Zi_XLOBDo_Y'],
  ['Sweet Dreams (Are Made of This)', 'Eurythmics', 1983, '1TfqLAPs4K3s2rJMoCokcS', 'qeMFqkcPYcg'],
  ['Everybody Wants to Rule the World', 'Tears for Fears', 1985, '2YiCMmONQcoMPX2bV1LxE0', 'aGCdLKXNF3w'],
  ['Livin’ on a Prayer', 'Bon Jovi', 1986, '37ZJ0p5Jm13JPevGcx4SkF', 'lDK9QqIzhwk'],
  ['Sweet Child o’ Mine', 'Guns N’ Roses', 1987, '7snQQk1zcKl8gZ92AnueZW', '1w7OgIMMRc4'],
  ['Enjoy the Silence', 'Depeche Mode', 1990, '6WK9dVrRABMkUXFLNlgWFh', 'aGSKrC7dGcY'],
  ['Smells Like Teen Spirit', 'Nirvana', 1991, '4CeeEOM32jQcH3eN9Q2dGj', 'hTWKbfoikeg'],
  ['Wonderwall', 'Oasis', 1995, '35EfXlRKogBr1RvrkFBMHr', 'bx1Bh8ZvH84'],
  ['Wannabe', 'Spice Girls', 1996, '1Je1IMUlBXcx1Fz0WE7oPT', 'gJLIiF15wjQ'],
  ['...Baby One More Time', 'Britney Spears', 1998, '3MjUtNVVq3C8Fn0MP3zhXa', 'C-u5WLJ9Yk4'],
  ['In the End', 'Linkin Park', 2000, '7q115ia4fQn9zonjpexWsY', 'eVTXPUF4Oz4'],
  ['Crazy in Love', 'Beyoncé feat. Jay-Z', 2003, '5IVuqXILoxVWvWEPm82Jxr', 'ViwtNLUqkMY'],
  ['Rolling in the Deep', 'Adele', 2010, '5ei5hxLl7yUk2WplfA42kf', 'rYEDA3JcQqw'],
  ['Uptown Funk', 'Mark Ronson feat. Bruno Mars', 2014, '32OlwWuMpZ6b0aN2RZOeMS', 'OPf0YbXqDm0'],
  ['Blinding Lights', 'The Weeknd', 2019, '0VjIjW4GlUZAMYd2vXMi3b', '4NRXx6U8ABQ'],
].map(([title, artist, year, spotifyId, youtubeId]) => ({
  title, artist, year, spotifyUrl: 'https://open.spotify.com/track/' + spotifyId, youtubeId, edition: 'Myster starter',
}));
