"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useClientRecentSales } from "@/hooks/useClientRecentSales";
import {
  CLIENT_SALES_DEFAULT_LIMIT,
  CLIENT_SALES_LIMIT_OPTIONS,
} from "@/lib/constants/clientSales";
import { formatReviewDate } from "@/lib/utils/dateUtils";
import { formatPrice } from "@/lib/utils/priceUtils";
import styles from "./ClientSalesSummary.module.css";

interface ClientSalesSummaryProps {
  isOpen: boolean;
  onClose: () => void;
  clientName: string;
}

const limitSelectOptions = CLIENT_SALES_LIMIT_OPTIONS.map((option) => ({
  value: String(option),
  label: `Últimas ${option}`,
}));

export function ClientSalesSummary({ isOpen, onClose, clientName }: ClientSalesSummaryProps) {
  const [limit, setLimit] = useState<number>(CLIENT_SALES_DEFAULT_LIMIT);
  const { data: sales = [], isLoading, isError } = useClientRecentSales(clientName, limit, isOpen);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={clientName.trim()} size="md" sheet bodyClassName={styles.modalBody}>
      <div className={styles.toolbar}>
        <span className={styles.toolbarLabel}>Ventas recientes</span>
        <div className={styles.limitSelect}>
          <Select
            value={String(limit)}
            onChange={(value) => setLimit(Number(value))}
            options={limitSelectOptions}
          />
        </div>
      </div>

      <div className={styles.scrollArea} data-testid="client-sales-scroll">
      {isLoading && <p className={styles.message}>Cargando...</p>}
      {isError && <p className={styles.message}>No se pudo cargar el resumen.</p>}
      {!isLoading && !isError && sales.length === 0 && (
        <p className={styles.message}>Este cliente no tiene ventas registradas.</p>
      )}

      <ul className={styles.list} data-testid="client-sales-list">
        {sales.map((sale) => (
          <li key={sale.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <span className={styles.date}>{formatReviewDate(sale.date)}</span>
              <span className={styles.total}>{formatPrice(sale.totalAmount)}</span>
            </div>
            <ul className={styles.items}>
              {sale.items.map((item, index) => (
                <li key={`${sale.id}-${index}`} className={styles.item}>
                  <span className={styles.itemName}>
                    {item.productName} {item.dimensionLabel}
                  </span>
                  <span className={styles.itemQuantity}>× {item.quantity}</span>
                </li>
              ))}
              {sale.items.length === 0 && <li className={styles.itemEmpty}>Sin productos</li>}
            </ul>
          </li>
        ))}
      </ul>
      </div>
    </Modal>
  );
}
