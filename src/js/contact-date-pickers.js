import flatpickr from "flatpickr";

function getToday() {
  return new Date();
}

export function initContactDatePickers(form) {
  const arrivalEl = form.querySelector('[name="arrival"]');
  const departureEl = form.querySelector('[name="departure"]');
  if (!arrivalEl || !departureEl) return;

  const sharedOptions = {
    altInput: true,
    altFormat: "F j, Y",
    dateFormat: "Y-m-d",
    altInputClass: "contact-form__input contact-form__input--date",
    minDate: getToday(),
    disableMobile: true,
    monthSelectorType: "dropdown",
    animate: true,
    locale: { firstDayOfWeek: 1 },
  };

  const addCalendarClass = (_, __, fp) => {
    fp.calendarContainer.classList.add("contact-flatpickr");
  };

  const departurePicker = flatpickr(departureEl, {
    ...sharedOptions,
    onReady: addCalendarClass,
  });

  flatpickr(arrivalEl, {
    ...sharedOptions,
    onReady: addCalendarClass,
    onChange(selectedDates) {
      const minDepart = selectedDates[0] || getToday();
      departurePicker.set("minDate", minDepart);
      const departDate = departurePicker.selectedDates[0];
      if (departDate && departDate < minDepart) {
        departurePicker.clear();
      }
    },
  });
}