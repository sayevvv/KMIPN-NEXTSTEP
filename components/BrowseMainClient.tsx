"use client";
import * as React from 'react';
import BrowseHydrator from '@/components/BrowseHydrator';

interface BrowseMainClientProps {
  items: any[];
  isLoggedIn: boolean;
  topicKey: string;
}

export default function BrowseMainClient({ items, isLoggedIn, topicKey }: BrowseMainClientProps) {
  return <BrowseHydrator items={items} isLoggedIn={isLoggedIn} topicKey={topicKey} />;
}
