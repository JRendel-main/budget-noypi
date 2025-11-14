-- BudgetNoypi Database Schema
-- Run this in your Supabase SQL Editor

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  is_recurring BOOLEAN DEFAULT FALSE,
  recurring_type TEXT CHECK (recurring_type IN ('weekly', 'monthly', 'semi-monthly')) NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS transactions_user_id_idx ON transactions(user_id);
CREATE INDEX IF NOT EXISTS transactions_created_at_idx ON transactions(created_at);
CREATE INDEX IF NOT EXISTS transactions_type_idx ON transactions(type);

-- Enable Row Level Security (RLS)
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Create policies for RLS
-- Users can only see their own transactions
CREATE POLICY "Users can view own transactions" ON transactions
  FOR SELECT USING (auth.uid() = user_id);

-- Users can only insert their own transactions
CREATE POLICY "Users can insert own transactions" ON transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can only update their own transactions
CREATE POLICY "Users can update own transactions" ON transactions
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can only delete their own transactions
CREATE POLICY "Users can delete own transactions" ON transactions
  FOR DELETE USING (auth.uid() = user_id);

-- Create budgets table
CREATE TABLE IF NOT EXISTS budgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  period TEXT NOT NULL CHECK (period IN ('monthly', 'weekly')),
  spent DECIMAL(10,2) DEFAULT 0 CHECK (spent >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for budgets
CREATE INDEX IF NOT EXISTS budgets_user_id_idx ON budgets(user_id);
CREATE INDEX IF NOT EXISTS budgets_category_idx ON budgets(category);

-- Enable Row Level Security for budgets
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

-- Create policies for budgets RLS
CREATE POLICY "Users can view own budgets" ON budgets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own budgets" ON budgets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own budgets" ON budgets
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own budgets" ON budgets
  FOR DELETE USING (auth.uid() = user_id);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_budgets_updated_at
  BEFORE UPDATE ON budgets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create transaction_splits table for splitting transactions across categories
CREATE TABLE IF NOT EXISTS transaction_splits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for transaction_splits
CREATE INDEX IF NOT EXISTS transaction_splits_transaction_id_idx ON transaction_splits(transaction_id);

-- Enable RLS for transaction_splits
ALTER TABLE transaction_splits ENABLE ROW LEVEL SECURITY;

-- Create policies for transaction_splits RLS
CREATE POLICY "Users can view own transaction splits" ON transaction_splits
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = transaction_splits.transaction_id
      AND transactions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own transaction splits" ON transaction_splits
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = transaction_splits.transaction_id
      AND transactions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own transaction splits" ON transaction_splits
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = transaction_splits.transaction_id
      AND transactions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own transaction splits" ON transaction_splits
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = transaction_splits.transaction_id
      AND transactions.user_id = auth.uid()
    )
  );

-- Create savings_goals table for sinking funds and savings goals
CREATE TABLE IF NOT EXISTS savings_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  target_amount DECIMAL(10,2) NOT NULL CHECK (target_amount > 0),
  current_amount DECIMAL(10,2) DEFAULT 0 CHECK (current_amount >= 0),
  target_date DATE,
  category TEXT, -- 'emergency', 'vacation', 'car', 'house', 'investment', 'other'
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for savings_goals
CREATE INDEX IF NOT EXISTS savings_goals_user_id_idx ON savings_goals(user_id);
CREATE INDEX IF NOT EXISTS savings_goals_category_idx ON savings_goals(category);

-- Enable RLS for savings_goals
ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;

-- Create policies for savings_goals RLS
CREATE POLICY "Users can view own savings goals" ON savings_goals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own savings goals" ON savings_goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own savings goals" ON savings_goals
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own savings goals" ON savings_goals
  FOR DELETE USING (auth.uid() = user_id);

-- Create custom_categories table for user-defined categories
CREATE TABLE IF NOT EXISTS custom_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  parent_category TEXT, -- for subcategories
  color TEXT, -- hex color code
  icon TEXT, -- icon name
  is_default BOOLEAN DEFAULT FALSE, -- system default categories
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for custom_categories
CREATE INDEX IF NOT EXISTS custom_categories_user_id_idx ON custom_categories(user_id);
CREATE INDEX IF NOT EXISTS custom_categories_type_idx ON custom_categories(type);

-- Enable RLS for custom_categories
ALTER TABLE custom_categories ENABLE ROW LEVEL SECURITY;

-- Create policies for custom_categories RLS
CREATE POLICY "Users can view own custom categories" ON custom_categories
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own custom categories" ON custom_categories
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own custom categories" ON custom_categories
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own custom categories" ON custom_categories
  FOR DELETE USING (auth.uid() = user_id);

-- Create receipt_attachments table for photo uploads
CREATE TABLE IF NOT EXISTS receipt_attachments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for receipt_attachments
CREATE INDEX IF NOT EXISTS receipt_attachments_transaction_id_idx ON receipt_attachments(transaction_id);

-- Enable RLS for receipt_attachments
ALTER TABLE receipt_attachments ENABLE ROW LEVEL SECURITY;

-- Create policies for receipt_attachments RLS
CREATE POLICY "Users can view own receipt attachments" ON receipt_attachments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = receipt_attachments.transaction_id
      AND transactions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own receipt attachments" ON receipt_attachments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = receipt_attachments.transaction_id
      AND transactions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own receipt attachments" ON receipt_attachments
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM transactions
      WHERE transactions.id = receipt_attachments.transaction_id
      AND transactions.user_id = auth.uid()
    )
  );

-- Create budget_settings table for different budgeting methods
CREATE TABLE IF NOT EXISTS budget_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  budgeting_method TEXT NOT NULL DEFAULT 'simple' CHECK (budgeting_method IN ('simple', 'zero-based', 'envelope')),
  carry_over_unused BOOLEAN DEFAULT FALSE, -- for zero-based budgeting
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id) -- one setting per user
);

-- Enable RLS for budget_settings
ALTER TABLE budget_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for budget_settings RLS
CREATE POLICY "Users can view own budget settings" ON budget_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own budget settings" ON budget_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own budget settings" ON budget_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- Note: Default categories will be created through the application UI
-- when users first sign up, rather than being pre-inserted in the database

-- Create updated_at triggers for new tables
CREATE TRIGGER update_savings_goals_updated_at
  BEFORE UPDATE ON savings_goals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_budget_settings_updated_at
  BEFORE UPDATE ON budget_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
