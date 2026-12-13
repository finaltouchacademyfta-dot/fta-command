/* FTA · zzM — one word for one thing: the academy says "Mentor", never "Teacher".
   Every screen, popup, toast, tooltip and placeholder passes through the translator; in English mode the
   word is switched there, so no page has to be edited and nothing stored changes (codes such as FTA-T04,
   saved data, permissions and Bangla mode are untouched). Text the owner has retyped in Settings → Text is left as written. */
(function () {
  'use strict';
  if (typeof tr !== 'function') return;
  const MAP = [[/\bTEACHERS\b/g, 'MENTORS'], [/\bTEACHER\b/g, 'MENTOR'], [/\bTeachers\b/g, 'Mentors'], [/\bTeacher\b/g, 'Mentor'], [/\bteachers\b/g, 'mentors'], [/\bteacher\b/g, 'mentor']];
  const mentorize = t => /teacher/i.test(t) ? MAP.reduce((o, m) => o.replace(m[0], m[1]), t) : t;
  const base = tr;
  tr = function (t) {
    const o = base.apply(this, arguments);
    if (typeof o !== 'string' || typeof LANG === 'undefined' || LANG !== 'en') return o;
    try { if (typeof OVR !== 'undefined' && OVR.t && OVR.t[t] != null) return o; } catch (e) { }
    return mentorize(o);
  };
  window.FTA = window.FTA || {}; window.FTA.mentorize = mentorize;
  try { if (typeof txAll === 'function') txAll(); } catch (e) { }

  /* "last 1 month" (singular) needs its own Bangla line, the dictionary only knew "last # months" */
  try { if (window.FTA_BNX) FTA_BNX.add({ 'Billed income against fees, salaries and costs · last # month': 'ফি, বেতন ও খরচের বিপরীতে বিল করা আয় · গত # মাস' }); } catch (e) { }
})();
