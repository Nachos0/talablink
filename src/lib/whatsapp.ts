export const isMobileDevice = (userAgent: string) =>
  /Android|iPhone|iPad|iPod|IEMobile|Opera Mini/i.test(userAgent);

export const whatsappUrl = (phone: string, message: string, mobile: boolean) => {
  const query = `phone=${phone}&text=${encodeURIComponent(message)}`;
  return mobile
    ? `whatsapp://send?${query}`
    : `https://web.whatsapp.com/send?${query}`;
};
