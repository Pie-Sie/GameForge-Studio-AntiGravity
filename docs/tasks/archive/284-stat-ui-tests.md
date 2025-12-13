# Task 284: Stat UI Tests

**Phase:** 1.2 Stat System  
**Priority:** 🟡 HIGH  
**Geschätzte Zeit:** 6-7 Stunden  
**Abhängigkeiten:** Task 280-283

## 🧪 Test-Suiten

### Integration Tests (12)
- StatBar + StatLabel together
- StatTooltip wraps StatLabel
- StatInspector contains all sub-components
- Multiple StatBars same entity
- EventBus cascading updates
- Edit mode propagation
- Filter affects all components
- Performance: 50 entities, 10 stats each
- Memory leak prevention
- Concurrent updates
- Race condition handling
- Theme switching

### Visual Regression Tests (8)
- StatBar color gradients
- StatTooltip positioning
- StatInspector layout
- Responsive breakpoints
- Dark/Light theme
- Hover states
- Animation frames
- Loading states

### Accessibility Tests (6)
- Keyboard navigation
- Screen reader labels
- Focus indicators
- ARIA attributes
- Contrast ratios
- Touch targets (mobile)

**Total:** 26 Tests

---

## ✅ DoD
- [ ] Alle 26 Tests bestehen
- [ ] Coverage 95%+
- [ ] Visual regression baseline
- [ ] Accessibility audit passed
