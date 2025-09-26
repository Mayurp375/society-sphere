-- Drop the existing policy first
DROP POLICY IF EXISTS "Admin can manage society members in their branch" ON public.society_members;

-- Drop any other related policies
DROP POLICY IF EXISTS "Admin manage; Manager insert in branch" ON public.society_members;
DROP POLICY IF EXISTS "Admin and Manager can manage (add,delete,edit) society members in their branch" ON public.society_members;

-- Create the policy with the requested name (fixed type casting)
CREATE POLICY "Admin can manage society members in their branch" ON public.society_members
  FOR ALL
  TO authenticated
  USING (
    (
      (auth.jwt() ->> 'role') = 'admin'
      AND society_id IN (
        SELECT s.id FROM public.societies s 
        WHERE s.branch_id = (auth.jwt() ->> 'branch_id')::integer
      )
    )
    OR false
  )
  WITH CHECK (
    (
      (auth.jwt() ->> 'role') = 'admin'
      AND society_id IN (
        SELECT s.id FROM public.societies s 
        WHERE s.branch_id = (auth.jwt() ->> 'branch_id')::integer
      )
    )
    OR
    (
      (auth.jwt() ->> 'role') = 'manager'
      AND society_id IN (
        SELECT s.id FROM public.societies s 
        WHERE s.branch_id = (auth.jwt() ->> 'branch_id')::integer
      )
    )
  );

-- Ensure index exists  
CREATE INDEX IF NOT EXISTS idx_societies_branch_id ON public.societies(branch_id);