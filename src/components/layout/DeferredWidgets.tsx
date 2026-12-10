'use client';

import dynamic from 'next/dynamic';

const ChatWidget = dynamic(() => import('@/components/chat/ChatWidget'), { ssr: false });
const BackToTop = dynamic(() => import('@/components/BackToTop'), { ssr: false });
const ShippingCalculatorModal = dynamic(() => import('@/components/ShippingCalculatorModal'), { ssr: false });

export default function DeferredWidgets({
  chatEnabled,
  chatStoreName,
  chatStoreIcon,
}: {
  chatEnabled: boolean;
  chatStoreName: string;
  chatStoreIcon: string;
}) {
  return (
    <>
      <ShippingCalculatorModal />
      <ChatWidget
        enabled={chatEnabled}
        storeName={chatStoreName}
        storeIcon={chatStoreIcon}
      />
      <BackToTop />
    </>
  );
}
