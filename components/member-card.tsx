'use client'

import { Member, calculateBalance, formatCurrency } from '@/lib/store'
import { Avatar } from '@/components/avatar'
import { ChevronRight } from 'lucide-react'

interface MemberCardProps {
  member: Member
  onClick: () => void
}

export function MemberCard({ member, onClick }: MemberCardProps) {
  const balance = calculateBalance(member)
  const isPositive = balance >= 0
  
  return (
    <button
      onClick={onClick}
      className="w-full p-4 bg-card border border-border rounded-xl flex items-center gap-3 hover:border-primary/35 active:bg-secondary active:scale-[0.995] transition-all"
    >
      <Avatar name={member.name} avatar={member.avatar} size="md" />
      
      <div className="flex-1 text-left min-w-0">
        <p className="font-medium text-foreground truncate">{member.name}</p>
        <p className="text-xs text-muted-foreground">
          {member.transactions.length} txn{member.transactions.length !== 1 ? 's' : ''}
        </p>
      </div>
      
      <div className="text-right">
        <p className={`font-bold font-mono tabular-nums ${isPositive ? 'text-success' : 'text-danger'}`}>
          {isPositive ? '+' : '-'}{formatCurrency(balance)}
        </p>
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
          {isPositive ? 'lena' : 'dena'}
        </p>
      </div>
      
      <ChevronRight className="w-4 h-4 text-muted-foreground" />
    </button>
  )
}
