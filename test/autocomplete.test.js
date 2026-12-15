import Autocomplete from "../autocomplete.js";
import test from "ava";

let form = document.createElement("form");
// Make our form available to jsdom
document.body.appendChild(form);

let singleEl = document.createElement("input");
singleEl.classList.add("autocomplete");
form.appendChild(singleEl);

let disabledEl = document.createElement("input");
disabledEl.classList.add("autocomplete");
disabledEl.setAttribute("disabled", "");
form.appendChild(disabledEl);

// Somehow new Event syntax is not working
Event = window.Event;

test("it can create", (t) => {
  let inst = new Autocomplete(singleEl);
  t.is(inst.constructor.name, "Autocomplete");
});
test("it can use init", (t) => {
  Autocomplete.init("input.autocomplete");
  let inst = Autocomplete.getInstance(singleEl);
  t.is(inst.constructor.name, "Autocomplete");
});
test("it can be disabled", (t) => {
  let disabledTags = Autocomplete.getInstance(disabledEl);
  let regularTags = Autocomplete.getInstance(singleEl);
  t.truthy(disabledTags.isDisabled());
  t.falsy(regularTags.isDisabled());
});
test("it doesn't contain debug log", (t) => {
  let count = (Autocomplete.toString().match(/console\.log/g) || []).length;
  t.is(count, 0, "The dev should pay more attention");
});

test("fixed positioning compensates visual viewport offsets", (t) => {
  const originalViewport = window.visualViewport;
  const listenerCalls = {
    added: [],
    removed: [],
  };
  const viewport = {
    offsetLeft: 30,
    offsetTop: 40,
    width: 300,
    height: 300,
    addEventListener: (type) => listenerCalls.added.push(type),
    removeEventListener: (type) => listenerCalls.removed.push(type),
  };
  Object.defineProperty(window, "visualViewport", {
    configurable: true,
    value: viewport,
  });
  t.teardown(() => {
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: originalViewport,
    });
  });

  const el = document.createElement("input");
  document.body.appendChild(el);
  const inst = new Autocomplete(el, { fixed: true });
  t.teardown(() => {
    if (Autocomplete.getInstance(el)) {
      inst.dispose();
    }
    el.remove();
  });

  let inputY = 100;
  inst._searchInput.getBoundingClientRect = () => ({
    x: 20,
    y: inputY,
    left: 20,
    top: inputY,
    width: 100,
    height: 20,
    right: 120,
    bottom: inputY + 20,
  });
  inst._dropElement.getBoundingClientRect = () => {
    const x = (parseFloat(inst._dropElement.style.left) || 0) - viewport.offsetLeft;
    const y = (parseFloat(inst._dropElement.style.top) || 0) - viewport.offsetTop;
    return {
      x,
      y,
      left: x,
      top: y,
      width: 100,
      height: 100,
      right: x + 100,
      bottom: y + 100,
    };
  };

  inst._positionMenu();

  t.is(inst._dropElement.style.left, "50px");
  t.is(inst._dropElement.style.top, "160px");
  t.is(inst._dropElement.style.transform, "unset");
  t.deepEqual(listenerCalls.added, ["scroll", "resize"]);

  viewport.height = 200;
  inst._positionMenu();
  t.is(inst._dropElement.style.transform, "translateY(calc(-100.1% - 20px))");
  t.is(inst._dropElement.style.maxHeight, "96px");

  // With less room above than below, the menu stays below and is cropped to
  // the visual viewport instead of being flipped offscreen.
  viewport.height = 150;
  inputY = 50;
  inst._positionMenu();
  t.is(inst._dropElement.style.transform, "unset");
  t.is(inst._dropElement.style.maxHeight, "76px");

  inst.dispose();
  t.deepEqual(listenerCalls.removed, ["scroll", "resize"]);
});
