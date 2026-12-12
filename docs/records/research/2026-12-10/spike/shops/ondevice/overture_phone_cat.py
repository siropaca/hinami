"""Phone coverage by category, and share of places whose phone is unique to them."""
import sys, duckdb
con = duckdb.connect()
con.sql(f"""create table f as select id, taxonomy.primary as cat, phones from read_parquet('{sys.argv[1]}')
where taxonomy.hierarchy[1]='food_and_drink' and addresses[1].country='JP'""")
print(con.sql("""select cat, count(*) n, round(100.0*avg(case when len(phones)>0 then 1 else 0 end),1) pct_phone
from f where cat in ('bar','pub','izakaya','cocktail_bar','wine_bar','cafe','coffee_shop','bakery','ramen_restaurant','sushi_restaurant','japanese_restaurant','restaurant')
group by cat order by n desc"""))
con.sql("""create table ph as select id, case when p like '+81%' then '0'||substr(p,4) else p end p
from (select id, regexp_replace(unnest(phones),'[^0-9+]','','g') p from f where len(phones)>0)""")
con.sql("create table pc as select p, count(distinct id) c from ph group by p")
n_unique_place = con.sql("select count(distinct ph.id) from ph join pc using(p) where c=1").fetchall()[0][0]
print("places with a phone unique to them:", n_unique_place, f"{100*n_unique_place/822600:.1f}%")
