export const formatDateTime = (value, language = 'uk') => {
  if (!value) {
    return '-';
  }

  return new Intl.DateTimeFormat(language === 'uk' ? 'uk-UA' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
};

export const toApiDate = (value) => {
  if (!value) {
    return '';
  }

  return new Date(value).toISOString();
};
