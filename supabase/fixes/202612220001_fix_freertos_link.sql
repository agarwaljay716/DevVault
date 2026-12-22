-- Live-database fix for the expired GitHub release-asset link on the FreeRTOS
-- Kernel Book entry. Safe to rerun; only replaces the expired URL.
-- Run manually in the Supabase SQL Editor after review and backup.

begin;

update public.books
set
  source_url = 'https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/releases/download/V1.1.0/Mastering-the-FreeRTOS-Real-Time-Kernel.v1.1.0.pdf',
  description = 'Official FreeRTOS Kernel Book (Release v1.1.0) PDF, 7.4 MB, published by FreeRTOS/Amazon Web Services. Visit the official source for its terms and current edition.',
  updated_at = now()
where id = 'res-pdf-5a5d25a050e6'
  and source_url like 'https://release-assets.githubusercontent.com/%';

update public.resources
set
  url = 'https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/releases/download/V1.1.0/Mastering-the-FreeRTOS-Real-Time-Kernel.v1.1.0.pdf',
  description = 'Official FreeRTOS Kernel Book (Release v1.1.0) PDF, 7.4 MB, published by FreeRTOS/Amazon Web Services. Visit the official source for its terms and current edition.'
where id = 'res-pdf-5a5d25a050e6'
  and url like 'https://release-assets.githubusercontent.com/%';

commit;
