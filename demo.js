// Offline demo deck so judges can try CramCoach without an API key.
export const DEMO = {
  subject: 'Engineering Maths: Fourier series and transforms',
  questions: [
    { topic: 'Fourier series', kind: 'flash', q: 'For a 2L-periodic f(x), write the Fourier coefficients a0, an, bn (series written as a0/2 + sum of an cos + bn sin).', answer: 'a0 = (1/L) integral from -L to L of f(x) dx\nan = (1/L) integral from -L to L of f(x) cos(n pi x / L) dx\nbn = (1/L) integral from -L to L of f(x) sin(n pi x / L) dx' },
    { topic: 'Even and odd functions', kind: 'mcq', q: 'The Fourier series of an odd periodic function contains only…', options: ['Cosine terms', 'Sine terms', 'A constant term', 'Both sine and cosine terms'], correct: 1, answer: 'Odd x even = odd, so every an integral (and a0) is zero. Only bn sine terms survive.' },
    { topic: 'Fourier series', kind: 'worked', q: 'Find bn for f(x) = x on (-pi, pi), extended 2pi-periodically.', answer: 'f is odd, so an = 0.\nbn = (1/pi) integral from -pi to pi of x sin(nx) dx = (2/pi) integral from 0 to pi of x sin(nx) dx\nIntegrate by parts: = (2/pi)[ -x cos(nx)/n from 0 to pi + (1/n) integral of cos(nx) ]\n= (2/pi)( -pi cos(n pi)/n ) = -2(-1)^n / n = 2(-1)^(n+1) / n' },
    { topic: 'Convergence', kind: 'mcq', q: 'At a jump discontinuity, the Fourier series of a piecewise smooth function converges to…', options: ['The left-hand limit', 'The right-hand limit', 'The average of the left and right limits', 'It diverges'], correct: 2, answer: 'Dirichlet\'s theorem: it converges to [f(x-) + f(x+)] / 2.' },
    { topic: 'Half-range expansions', kind: 'mcq', q: 'A half-range COSINE expansion of f on (0, L) is the full Fourier series of which extension of f?', options: ['Its even extension', 'Its odd extension', 'Its periodic extension with period L', 'Its zero extension'], correct: 0, answer: 'Extending f as an even function kills every bn, leaving only cosines.' },
    { topic: 'Parseval', kind: 'flash', q: 'State Parseval\'s identity for a 2L-periodic Fourier series (a0/2 convention).', answer: '(1/L) integral from -L to L of f(x)^2 dx = a0^2/2 + sum over n of (an^2 + bn^2)' },
    { topic: 'Fourier transform', kind: 'worked', q: 'Find the Fourier transform F(w) = integral of f(t) e^(-iwt) dt of the pulse f(t) = 1 for |t| < a, 0 otherwise.', answer: 'F(w) = integral from -a to a of e^(-iwt) dt = [e^(-iwt)/(-iw)] from -a to a\n= (e^(iwa) - e^(-iwa)) / (iw) = 2 sin(aw) / w   (and F(0) = 2a)' },
    { topic: 'Fourier transform', kind: 'mcq', q: 'If f(t) has transform F(w), what is the transform of f(t - t0)?', options: ['F(w - t0)', 'e^(-iw t0) F(w)', 'e^(iw t0) F(w)', 't0 F(w)'], correct: 1, answer: 'Time shift theorem: substitute u = t - t0, giving e^(-iw t0) F(w). A delay only changes the phase.' },
  ],
};
