# Label Widget - Quick Verification Test Suite

**Date:** 2025-11-14  
**Purpose:** End-to-End Verification nach Typography-Bugfix  
**Status:** Ready for Manual Testing

---

## 🎯 Test Coverage

1. ✅ Typography Changes (fontSize, fontFamily, color)
2. ✅ Text Presets (Heading 1/2, Body, Caption)
3. ✅ Border Isolation (Border nur auf Container, nicht Wrapper)
4. ✅ Element Type Toggle (div vs span)
5. ✅ Mini-Markup Support (**bold**, *italic*, x^2^, H~2~O)
6. ✅ Debug Script (Automated Console Check)

---

## 📋 Pre-Requisites

- ✅ Dev Server running: http://localhost:3000
- ✅ Browser: Chrome/Edge (with DevTools)
- ✅ LabelWidget in UI Editor (create one if not present)

---

## 🧪 Test 1: Typography Changes

**Steps:**
1. Open http://localhost:3000
2. Add Label Widget (or select existing one)
3. Open Inspector → Typography Section
4. **Change fontSize:** Set to `48px`
5. **Change fontFamily:** Set to `Arial`
6. **Change color:** Set to `#FF0000` (red)

**Expected Results:**
- ✅ Text becomes LARGER (48px)
- ✅ Text uses ARIAL font
- ✅ Text is RED color
- ✅ Changes apply IMMEDIATELY (no page reload needed)

**Acceptance Criteria:**
- Visual changes match Inspector values
- NO console errors

---

## 🧪 Test 2: Text Presets

**Steps:**
1. Select Label Widget
2. Inspector → Presets Section → Text Preset
3. **Select "Heading 1":**
   - Expected: fontSize 28px, fontWeight 700
4. **Select "Caption":**
   - Expected: fontSize 12px, fontWeight 400
5. **Override Preset:** Change fontSize to 64px manually
   - Expected: fontSize 64px (user value overrides preset!)

**Expected Results:**
- ✅ Preset changes apply immediately
- ✅ User overrides ALWAYS win over preset defaults
- ✅ Preset dropdown shows current selection

**Acceptance Criteria:**
- Preset values apply correctly
- User values have priority over presets
- NO console errors

---

## 🧪 Test 3: Border Isolation

**Steps:**
1. Select Label Widget
2. Inspector → Border Section
3. **Set Border:**
   - borderWidth: `2px`
   - borderStyle: `solid`
   - borderColor: `#00FF00` (green)
   - borderRadius: `8px`

**Expected Results:**
- ✅ Border appears ONLY on text container (inner span)
- ✅ Border does NOT appear on outer wrapper (label div)
- ✅ Border is GREEN, 2px, rounded corners

**Verification:**
- Open DevTools (F12) → Elements Tab
- Inspect Label Widget structure:
  ```html
  <div data-widget-type="label">         <!-- NO BORDER! -->
    <div style="border: 2px solid ...">  <!-- BORDER HERE! -->
      <span data-text-container>Text</span>
    </div>
  </div>
  ```

**Acceptance Criteria:**
- Border only on container, NOT wrapper
- NO double borders
- NO console errors

---

## 🧪 Test 4: Element Type Toggle

**Steps:**
1. Select Label Widget
2. Inspector → Properties → Element Type
3. **Select "div":**
   - Expected: Block-level display
4. **Select "span":**
   - Expected: Inline display

**Expected Results:**
- ✅ `div` mode: Widget takes full width (block)
- ✅ `span` mode: Widget width = text width (inline)
- ✅ Typography works in BOTH modes

**Verification:**
- DevTools → Elements Tab:
  - `div` mode: `<div style="display: block">`
  - `span` mode: `<span style="display: inline-block">`

**Acceptance Criteria:**
- Element type changes apply correctly
- Typography styles preserved in both modes
- NO console errors

---

## 🧪 Test 5: Mini-Markup Support

**Steps:**
1. Select Label Widget
2. Inspector → Properties → Text
3. **Enter Mini-Markup:**
   ```
   **Bold Text** and *Italic Text* and x^2^ and H~2~O
   ```

**Expected Results:**
- ✅ **Bold Text** → rendered as `<strong>`
- ✅ *Italic Text* → rendered as `<em>`
- ✅ x^2^ → rendered as x<sup>2</sup>
- ✅ H~2~O → rendered as H<sub>2</sub>O
- ✅ ALL markup inherits typography (fontSize, fontFamily, color)

**Verification:**
- DevTools → Elements Tab:
  ```html
  <span data-text-container>
    <strong>Bold Text</strong> and <em>Italic Text</em> and x<sup>2</sup> and H<sub>2</sub>O
  </span>
  ```

**Acceptance Criteria:**
- Markup renders correctly
- Typography inheritance works (all elements use same fontSize/fontFamily)
- NO console errors

---

## 🧪 Test 6: Automated Debug Script

**Purpose:** Verify inline styles are correctly applied

**Steps:**
1. Open http://localhost:3000
2. Ensure Label Widget exists
3. Open DevTools (F12) → Console Tab
4. **Copy & Paste this script:**

```javascript
// === LABEL WIDGET DEBUG SCRIPT ===
(function() {
    console.log('🔍 Label Widget Debug...\n');
    
    const widget = document.querySelector('[data-widget-type="label"]');
    if (!widget) {
        console.error('❌ NO Label Widget found!');
        return;
    }
    
    const span = widget.querySelector('span[data-text-container="true"]');
    if (!span) {
        console.error('❌ NO Text Span found!');
        return;
    }
    
    const inline = {
        fontSize: span.style.fontSize || 'NOT SET ❌',
        fontFamily: span.style.fontFamily || 'NOT SET ❌',
        fontWeight: span.style.fontWeight || 'NOT SET ❌',
        color: span.style.color || 'NOT SET ❌'
    };
    
    const computed = window.getComputedStyle(span);
    
    console.log('📊 INLINE STYLES:');
    console.table(inline);
    
    console.log('\n📊 COMPUTED STYLES:');
    console.table({
        fontSize: computed.fontSize,
        fontFamily: computed.fontFamily,
        fontWeight: computed.fontWeight,
        color: computed.color
    });
    
    console.log('\n🔬 VERIFICATION:');
    let passed = 0, failed = 0;
    
    if (inline.fontSize !== 'NOT SET ❌') {
        console.log('✅ fontSize in inline styles:', inline.fontSize);
        passed++;
    } else {
        console.error('❌ fontSize NOT in inline styles!');
        failed++;
    }
    
    if (inline.fontFamily !== 'NOT SET ❌') {
        console.log('✅ fontFamily in inline styles:', inline.fontFamily);
        passed++;
    } else {
        console.error('❌ fontFamily NOT in inline styles!');
        failed++;
    }
    
    console.log('\n' + '='.repeat(60));
    if (failed === 0) {
        console.log('%c✅ ALL CHECKS PASSED!', 'color: green; font-weight: bold; font-size: 16px;');
    } else {
        console.error('❌ ' + failed + ' checks failed!');
    }
    console.log('='.repeat(60));
})();
```

**Expected Console Output:**
```
✅ fontSize in inline styles: 48px
✅ fontFamily in inline styles: Arial
✅ ALL CHECKS PASSED!
```

**Acceptance Criteria:**
- Script runs without errors
- ALL checks pass (no "NOT SET" warnings)
- Inline styles match Inspector values

---

## 🔧 Troubleshooting

### Issue: fontSize/fontFamily show "NOT SET ❌"

**Diagnosis:**
- Typography Bug NOT fully fixed
- Check Console for `[LabelWidget] Props Analysis` logs
- Verify `widgetStyles.typography` is not undefined

**Solution:**
- Check `TextStyleService.applyPresetToStyles()` merge order
- Check `LabelWidget.tsx` textSpanStyle fallback chain
- See: `docs/widgets/LABEL_WIDGET_TYPOGRAPHY_BUG.md`

---

### Issue: Preset overrides user values

**Diagnosis:**
- Merge order in `TextStyleService` is wrong

**Solution:**
- Verify: `{ ...preset, ...userValue }` (NOT `{ ...userValue, ...preset }`)
- User values MUST override preset defaults

---

### Issue: Border appears on wrapper instead of container

**Diagnosis:**
- `getCombinedStyles()` in Column.tsx leaks border to wrapper

**Solution:**
- Verify border properties are filtered in `getCombinedStyles()`
- Border should ONLY be in `containerStyle`, NOT `widgetWrapperStyle`

---

## ✅ Success Criteria (All Tests)

- ✅ Typography changes work (fontSize, fontFamily, color)
- ✅ Presets apply correctly (user values override presets)
- ✅ Border isolation works (no double borders)
- ✅ Element toggle works (div/span)
- ✅ Mini-Markup renders correctly
- ✅ Debug script passes all checks
- ✅ NO console errors or warnings

**If ALL tests pass:**
- Label Widget is production-ready
- Typography Bug is fully fixed
- Proceed to Phase 2: ValueDisplayWidget

---

## 📊 Test Results Log

**Tester:** _____________________  
**Date:** _____________________  
**Browser:** _____________________  

| Test | Status | Notes |
|------|--------|-------|
| T1: Typography Changes | ⬜ PASS / ⬜ FAIL | |
| T2: Text Presets | ⬜ PASS / ⬜ FAIL | |
| T3: Border Isolation | ⬜ PASS / ⬜ FAIL | |
| T4: Element Toggle | ⬜ PASS / ⬜ FAIL | |
| T5: Mini-Markup | ⬜ PASS / ⬜ FAIL | |
| T6: Debug Script | ⬜ PASS / ⬜ FAIL | |

**Overall Result:** ⬜ PASS / ⬜ FAIL

**Issues Found:**
___________________________________________
___________________________________________
___________________________________________

**Next Steps:**
___________________________________________
___________________________________________
___________________________________________
