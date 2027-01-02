# AURELIA Design Guide

## 1. Style
Modern, professional, clean, welcoming and trustworthy. Use generous spacing and avoid clutter.

## 2. Colors
| Use | Color |
|---|---|
| Primary (buttons, links) | `#0F766E` |
| Primary hover | `#115E59` |
| Page background | `#F8FAFC` |
| Surface (cards) | `#FFFFFF` |
| Main text | `#0F172A` |
| Secondary text | `#475569` |
| Decorative border | `#E2E8F0` |
| Input border | `#64748B` |
| Success | `#15803D` |
| Warning | `#B45309` |
| Error | `#B91C1C` |

Define these as Tailwind theme tokens. Do not hardcode colors in components.

## 3. Typography
- Font: Inter, with a system sans-serif fallback
- Body: 16px. Small text: 14px minimum.
- Headings: semibold, with a clear size hierarchy

## 4. Layout and Components
- Mobile-first, using a 4px spacing scale
- Corners: 8px for inputs and buttons, 12px for cards
- Touch targets: at least 44px high
- One primary button per section
- Labels above inputs, with errors below them
- Confirm destructive actions in a modal
- Status badges use text as well as color

## 5. Layouts by Area
- **Public:** top navigation, clear "Book Appointment" button, footer
- **Booking:** step indicator and appointment summary
- **Patient:** simple navigation and appointment cards
- **Dentist, staff and owner:** sidebar that collapses on mobile
- **Tables:** become cards or scroll horizontally on small screens

## 6. Accessibility
- Meet WCAG 2.1 AA
- Visible focus states and full keyboard support
- Descriptive alt text
- Respect reduced-motion settings