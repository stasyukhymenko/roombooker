export const getRoomImages = (room) => {
  const images = [];

  if (Array.isArray(room?.imageUrls)) {
    images.push(...room.imageUrls);
  }

  if (room?.imageUrl) {
    images.unshift(room.imageUrl);
  }

  return [...new Set(images.map((image) => String(image).trim()).filter(Boolean))];
};
