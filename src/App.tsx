/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { BakiKhata } from './components/BakiKhata';
import { Dashboard } from './components/Dashboard';
import { Layout } from './components/Layout';
import {
  CollectBakiModal,
  ConfirmModal,
  NewCustomerModal,
  SaleReceiptModal,
  StockInModal,
} from './components/Modals';
import { ReportsBackup } from './components/ReportsBackup';
import { SalesPOS } from './components/SalesPOS';
import { StockManager } from './components/StockManager';
import { useShopStore } from './hooks/useShopStore';
import { Customer, SaleRecord, TabId } from './types/shop';

export default function App() {
  const {
    data,
    addStockIn,
    updateProduct,
    deleteProduct,
    recordSale,
    addCustomer,
    collectBaki,
    addManualBaki,
    updateShopProfile,
    clearDemoData,
    restoreDemoData,
    importBackupJSON,
  } = useShopStore();

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [selectedBakiCustomerId, setSelectedBakiCustomerId] = useState<string | null>(null);

  // Shared Modal States
  const [stockInModal, setStockInModal] = useState<{ open: boolean; productId?: string }>({
    open: false,
  });
  const [collectBakiModal, setCollectBakiModal] = useState<{
    open: boolean;
    customerId?: string;
  }>({
    open: false,
  });
  const [newCustomerModal, setNewCustomerModal] = useState<{
    open: boolean;
    onCreated?: (cust: Customer) => void;
  }>({
    open: false,
  });
  const [showClearDemoConfirm, setShowClearDemoConfirm] = useState(false);
  const [receiptSale, setReceiptSale] = useState<SaleRecord | null>(null);

  const lowStockCount = useMemo(
    () => data.products.filter((p) => p.quantity <= p.lowStockThreshold).length,
    [data.products]
  );

  return (
    <>
      <Layout
        activeTab={activeTab}
        onTabChange={setActiveTab}
        shopName={data.profile.shopName}
        isDemoData={data.isDemoData}
        lowStockCount={lowStockCount}
        onQuickNewSale={() => setActiveTab('pos')}
        onRequestClearDemo={() => setShowClearDemoConfirm(true)}
      >
        {activeTab === 'dashboard' && (
          <Dashboard
            data={data}
            onNewSale={() => setActiveTab('pos')}
            onOpenStockIn={(productId) => setStockInModal({ open: true, productId })}
            onOpenCollectBaki={(customerId) =>
              setCollectBakiModal({ open: true, customerId })
            }
            onOpenNewCustomer={() =>
              setNewCustomerModal({
                open: true,
                onCreated: (cust) => {
                  setSelectedBakiCustomerId(cust.id);
                  setActiveTab('baki');
                },
              })
            }
            onNavigateBakiCustomer={(customerId) => {
              setSelectedBakiCustomerId(customerId);
              setActiveTab('baki');
            }}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'pos' && (
          <SalesPOS
            products={data.products}
            customers={data.customers}
            sales={data.sales}
            onRecordSale={recordSale}
            onOpenNewCustomer={(onCreated) =>
              setNewCustomerModal({ open: true, onCreated })
            }
            onViewReceipt={(sale) => setReceiptSale(sale)}
          />
        )}

        {activeTab === 'stock' && (
          <StockManager
            products={data.products}
            stockIns={data.stockIns}
            onOpenStockIn={(productId) => setStockInModal({ open: true, productId })}
            onUpdateProduct={updateProduct}
            onDeleteProduct={deleteProduct}
          />
        )}

        {activeTab === 'baki' && (
          <BakiKhata
            customers={data.customers}
            bakiEntries={data.bakiEntries}
            selectedCustomerId={selectedBakiCustomerId}
            onSelectCustomer={setSelectedBakiCustomerId}
            onOpenNewCustomer={(onCreated) =>
              setNewCustomerModal({ open: true, onCreated })
            }
            onOpenCollectBaki={(customerId) =>
              setCollectBakiModal({ open: true, customerId })
            }
            onAddManualBaki={addManualBaki}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsBackup
            data={data}
            onImportBackup={importBackupJSON}
            onUpdateProfile={updateShopProfile}
            onRequestClearDemo={() => setShowClearDemoConfirm(true)}
            onRestoreDemo={restoreDemoData}
          />
        )}
      </Layout>

      {/* Global Action Modals */}
      <StockInModal
        isOpen={stockInModal.open}
        onClose={() => setStockInModal({ open: false })}
        products={data.products}
        initialProductId={stockInModal.productId}
        onSave={addStockIn}
      />

      <CollectBakiModal
        isOpen={collectBakiModal.open}
        onClose={() => setCollectBakiModal({ open: false })}
        customers={data.customers}
        initialCustomerId={collectBakiModal.customerId}
        onCollect={collectBaki}
      />

      <NewCustomerModal
        isOpen={newCustomerModal.open}
        onClose={() => setNewCustomerModal({ open: false })}
        onSave={addCustomer}
        onCreated={newCustomerModal.onCreated}
      />

      <ConfirmModal
        isOpen={showClearDemoConfirm}
        onClose={() => setShowClearDemoConfirm(false)}
        onConfirm={() => {
          clearDemoData();
          setSelectedBakiCustomerId(null);
        }}
        title="সব ডেমো / বর্তমান ডেটা মুছে ফেলবেন?"
        description="এতে দোকানের সকল পণ্য, বিক্রি, এবং বাকির খাতার হিসাব খালি হয়ে যাবে যাতে আপনি নিজের আসল দোকানের হিসাব শুরু করতে পারেন। প্রয়োজনে আগে রিপোর্ট পেজ থেকে JSON ব্যাকআপ ডাউনলোড করে নিন।"
        confirmLabel="হ্যাঁ, সব মুছে নতুন শুরু করুন"
        danger
      />

      <SaleReceiptModal
        sale={receiptSale}
        profile={data.profile}
        onClose={() => setReceiptSale(null)}
      />
    </>
  );
}
