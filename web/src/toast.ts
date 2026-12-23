/** Tiny pub/sub for little encouragement pop-ups ("you're doing great!"). */
export type Toast = { id: number; text: string }
const subs = new Set<(t: Toast) => void>()
let n = 0
export const onToast = (f: (t: Toast) => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}
export const toast = (text: string) => subs.forEach((f) => f({ id: ++n, text }))

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]

export const praise = {
  streak: (k: number) => toast(pick([`🔥 ${k} right in a row! You're on fire, Astha!`, `✨ ${k} in a row! Brilliant going!`, `💪 ${k} straight! Keep this energy!`])),
  unit: () => toast(pick(['🎉 Unit completed! So proud of you, Astha 💖', '🌟 Another unit done! You are doing amazing!', '👏 Well done! One more step closer to the top!'])),
  subject: () => toast('🏆 Whole subject finished! Astha, you are a star! 🎊'),
  quiz: (pct: number) =>
    toast(
      pct >= 80
        ? pick(['🌟 Outstanding score! You really know this!', '🏅 Superb! That is topper material!'])
        : pct >= 50
          ? pick(['👍 Good going! A little more revision and you will ace it.', '💪 Nice work! Review the missed ones and go again.'])
          : pick(['💖 Every attempt makes you stronger. Check the answers and try again!', '🌱 You are learning. Try again, it gets easier!']),
    ),
  focus: (min: number) =>
    toast(min % 25 === 0 ? `🍵 ${min} minutes of deep focus! Take a 5 minute break, you earned it.` : `🎯 ${min} minutes focused. You are going really well!`),
  focusDone: (min: number) => toast(min >= 1 ? `👏 Lovely session! ${min} minute${min > 1 ? 's' : ''} of focus. Proud of you!` : '👍 Focus mode off. Come back soon!'),
  focusOn: () => toast('🎯 Focus mode on. Music paused. You can do this, Astha! 💪'),
}
