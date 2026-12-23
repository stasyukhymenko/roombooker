const appName = process.env.APP_NAME || 'RoomBooker';

const escapeHtml = (value = '') => {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
};

const formatDateTime = (value) => {
  return new Intl.DateTimeFormat('uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
};

const statusLabels = {
  pending: 'очікує',
  approved: 'підтверджено',
  cancelled: 'скасовано',
  rejected: 'відхилено',
};

const cancellationReasonLabels = {
  user_cancelled: 'скасовано вами',
  manager_cancelled: 'скасовано відповідальним за кімнату',
  room_deleted: 'скасовано через видалення кімнати',
};

const buildLayout = ({ title, intro, buttonText, buttonUrl, details = [], note = '' }) => {
  const detailsHtml = details
    .filter((item) => item.value)
    .map(
      (item) => `
        <tr>
          <td style="padding:10px 0;color:#66727c;font-size:14px;">${escapeHtml(item.label)}</td>
          <td style="padding:10px 0;color:#172026;font-size:14px;font-weight:700;text-align:right;">${escapeHtml(item.value)}</td>
        </tr>
      `,
    )
    .join('');

  return `
    <!doctype html>
    <html lang="uk">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${escapeHtml(title)}</title>
      </head>
      <body style="margin:0;background:#f7f9fb;font-family:Inter,Segoe UI,Arial,sans-serif;color:#172026;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f9fb;padding:28px 16px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #dfe7eb;border-radius:12px;box-shadow:0 12px 28px rgba(23,32,38,0.08);overflow:hidden;">
                <tr>
                  <td style="background:#147d76;padding:22px 28px;color:#ffffff;">
                    <div style="display:inline-block;width:34px;height:34px;border-radius:8px;background:#ffffff;color:#147d76;text-align:center;line-height:34px;font-weight:900;margin-right:10px;">R</div>
                    <span style="font-size:22px;font-weight:900;vertical-align:middle;">${escapeHtml(appName)}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px 28px;">
                    <h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#172026;">${escapeHtml(title)}</h1>
                    <p style="margin:0 0 22px;color:#66727c;font-size:16px;line-height:1.55;">${escapeHtml(intro)}</p>
                    ${
                      detailsHtml
                        ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #dfe7eb;border-bottom:1px solid #dfe7eb;margin:0 0 24px;">${detailsHtml}</table>`
                        : ''
                    }
                    ${
                      buttonUrl
                        ? `<a href="${escapeHtml(buttonUrl)}" style="display:inline-block;background:#147d76;color:#ffffff;text-decoration:none;border-radius:8px;padding:13px 18px;font-size:15px;font-weight:900;">${escapeHtml(buttonText)}</a>`
                        : ''
                    }
                    ${
                      note
                        ? `<p style="margin:22px 0 0;color:#66727c;font-size:13px;line-height:1.5;">${escapeHtml(note)}</p>`
                        : ''
                    }
                  </td>
                </tr>
              </table>
              <p style="margin:18px 0 0;color:#66727c;font-size:12px;">Це автоматичний лист від ${escapeHtml(appName)}.</p>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
};

export const emailVerificationTemplate = ({ name, verifyUrl }) => ({
  subject: 'Підтвердження пошти RoomBooker',
  html: buildLayout({
    title: 'Підтвердіть ел. пошту',
    intro: `Вітаємо, ${name}! Натисніть кнопку нижче, щоб активувати акаунт і почати бронювати кімнати.`,
    buttonText: 'Підтвердити пошту',
    buttonUrl: verifyUrl,
    note: 'Посилання діє 24 години. Якщо ви не створювали акаунт, просто проігноруйте цей лист.',
  }),
  text: `Підтвердіть ел. пошту: ${verifyUrl}`,
});

export const passwordResetTemplate = ({ name, resetUrl }) => ({
  subject: 'Скидання пароля RoomBooker',
  html: buildLayout({
    title: 'Скидання пароля',
    intro: `${name}, ми отримали запит на зміну пароля. Натисніть кнопку нижче та задайте новий пароль.`,
    buttonText: 'Скинути пароль',
    buttonUrl: resetUrl,
    note: 'Посилання діє 1 годину. Якщо це були не ви, пароль залишиться без змін.',
  }),
  text: `Скидання пароля: ${resetUrl}`,
});

export const bookingCreatedTemplate = ({ name, roomName, startTime, endTime }) => ({
  subject: 'Заявку на бронювання створено',
  html: buildLayout({
    title: 'Заявку створено',
    intro: `${name}, вашу заявку отримано. Після рішення відповідального ви отримаєте окремий лист.`,
    details: [
      { label: 'Кімната', value: roomName },
      { label: 'Початок', value: formatDateTime(startTime) },
      { label: 'Кінець', value: formatDateTime(endTime) },
      { label: 'Статус', value: statusLabels.pending },
    ],
  }),
  text: `Заявку створено. Кімната: ${roomName}. Початок: ${formatDateTime(startTime)}. Кінець: ${formatDateTime(endTime)}.`,
});

export const managerBookingRequestTemplate = ({ managerName, requesterName, roomName, startTime, endTime, comment, panelUrl }) => ({
  subject: 'Нова заявка на вашу кімнату',
  html: buildLayout({
    title: 'Нова заявка',
    intro: `${managerName}, користувач ${requesterName} створив заявку на кімнату, якою ви керуєте.`,
    buttonText: 'Відкрити заявки',
    buttonUrl: panelUrl,
    details: [
      { label: 'Кімната', value: roomName },
      { label: 'Початок', value: formatDateTime(startTime) },
      { label: 'Кінець', value: formatDateTime(endTime) },
      { label: 'Коментар', value: comment },
    ],
  }),
  text: `Нова заявка. Кімната: ${roomName}. Користувач: ${requesterName}.`,
});

export const bookingStatusTemplate = ({ name, roomName, status, startTime, endTime, contactInfo, cancellationReason }) => ({
  subject: `Бронювання ${statusLabels[status] || status}`,
  html: buildLayout({
    title: `Бронювання ${statusLabels[status] || status}`,
    intro:
      status === 'approved'
        ? `${name}, вашу заявку підтверджено. Контактна інформація доступна нижче.`
        : status === 'cancelled'
          ? `${name}, ваше бронювання скасовано. Деталі скасування доступні нижче.`
        : `${name}, статус вашого бронювання оновлено.`,
    details: [
      { label: 'Кімната', value: roomName },
      { label: 'Початок', value: formatDateTime(startTime) },
      { label: 'Кінець', value: formatDateTime(endTime) },
      { label: 'Статус', value: statusLabels[status] || status },
      { label: 'Причина', value: status === 'cancelled' ? cancellationReasonLabels[cancellationReason] : '' },
      { label: 'Контактна інформація', value: status === 'approved' ? contactInfo : '' },
    ],
  }),
  text: `Статус бронювання: ${statusLabels[status] || status}. Кімната: ${roomName}.`,
});
