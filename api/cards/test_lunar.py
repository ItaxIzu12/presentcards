"""The table of Chinese New Year against the sky, worked out here independently.

New moons and the longitude of the sun after Jean Meeus, Astronomical
Algorithms (2nd edition), good to well under a minute. The rules are those of
GB/T 33661-2017: days begin at midnight in Beijing, the winter solstice is in
the eleventh month, and a month without a principal solar term is a leap month.
Only for this check, Sealday itself reads the table.
"""
from datetime import date, datetime, timedelta
from math import floor, radians as r, sin

from django.test import SimpleTestCase

from .lunar import ANIMALS, CHINESE_NEW_YEAR, animal


def delta_t(y):  # seconds, Espenak/Meeus long-term fit for 2005-2050 and after
    t=y-2000
    if y<2050: return 62.92+0.32217*t+0.005589*t*t
    return -20+32*((y-1820)/100)**2-0.5628*(2150-y)

def new_moon(k):
    T=k/1236.85
    J=2451550.09766+29.530588861*k+0.00015437*T**2-0.000000150*T**3
    E=1-0.002516*T-0.0000074*T*T
    M=r(2.5534+29.10535670*k-0.0000014*T*T); m=r(201.5643+385.81693528*k+0.0107582*T*T+0.00001238*T**3)
    F=r(160.7108+390.67050284*k-0.0016118*T*T); O=r(124.7746-1.56375588*k+0.0020672*T*T)
    c=(-0.40720*sin(m)+0.17241*E*sin(M)+0.01608*sin(2*m)+0.01039*sin(2*F)+0.00739*E*sin(m-M)-0.00514*E*sin(m+M)
       +0.00208*E*E*sin(2*M)-0.00111*sin(m-2*F)-0.00057*sin(m+2*F)+0.00056*E*sin(2*m+M)-0.00042*sin(3*m)
       +0.00042*E*sin(M+2*F)+0.00038*E*sin(M-2*F)-0.00024*E*sin(2*m-M)-0.00017*sin(O)-0.00007*sin(m+2*M)
       +0.00004*sin(2*m-2*F)+0.00004*sin(3*M)+0.00003*sin(m+M-2*F)+0.00003*sin(2*m+2*F)-0.00003*sin(m+M+2*F)
       +0.00003*sin(m-M+2*F)-0.00002*sin(m-M-2*F)-0.00002*sin(3*m+M)+0.00002*sin(4*m))
    A=[(299.77+0.107408*k-0.009173*T*T,325),(251.88+0.016321*k,165),(251.83+26.651886*k,164),(349.42+36.412478*k,126),
       (84.66+18.206239*k,110),(141.74+53.303771*k,62),(207.14+2.453732*k,60),(154.84+7.306860*k,56),(34.52+27.261239*k,47),
       (207.19+0.121824*k,42),(291.34+1.844379*k,40),(161.72+24.198154*k,37),(239.56+25.513099*k,35),(331.55+3.592518*k,23)]
    return J+c+sum(w*1e-6*sin(r(a)) for a,w in A)

def sun(jd):
    T=(jd-2451545)/36525
    L=280.46646+36000.76983*T+0.0003032*T*T; M=r(357.52911+35999.05029*T-0.0001537*T*T)
    C=(1.914602-0.004817*T)*sin(M)+(0.019993-0.000101*T)*sin(2*M)+0.000289*sin(3*M)
    return (L+C-0.00569-0.00478*sin(r(125.04-1934.136*T)))%360

def beijing(jde,y): return datetime(2000,1,1,12)+timedelta(days=jde-2451545.0-delta_t(y)/86400+8/24)

def solstice(y):  # sun at 270 degrees
    jd=2451545+(y-2000)*365.2425+355
    for _ in range(30): jd+=((270-sun(jd)+180)%360-180)*365.2422/360
    return jd

def months(a,b):  # new moons as Beijing dates between two JDs
    k=floor((a-2451550.1)/29.530588861)-1; out=[]
    while (j:=new_moon(k))<b+31: out.append(j); k+=1
    return out

def new_year(y):
    """Rule of 1645/GB/T 33661-2017: the winter solstice is in month 11; a month without a principal term is leap."""
    s0,s1=beijing(solstice(y-2),y-2).date(),None
    s0=beijing(solstice(y-1),y-1).date(); s1=beijing(solstice(y),y).date()
    d=[(beijing(j,y).date(),beijing(j,y)) for j in months(solstice(y-1)-40,solstice(y)+5)]
    i=max(n for n,(x,_) in enumerate(d) if x<=s0); e=max(n for n,(x,_) in enumerate(d) if x<=s1)
    leapyear=(e-i)==13
    def term(x):  # solar term index at 00:00 Beijing
        jd=(datetime(x.year,x.month,x.day)-datetime(2000,1,1,12)).total_seconds()/86400+2451545-8/24+delta_t(y)/86400
        return floor(sun(jd)/30)
    n,num,used=i,11,False
    while True:
        n+=1
        if leapyear and not used and term(d[n][0])==term(d[n+1][0]): used=True; continue
        num=num%12+1
        if num==1: return d[n]


class ChineseNewYearTests(SimpleTestCase):
    def test_every_date_agrees_with_sun_and_moon(self):
        for year, (month, day) in CHINESE_NEW_YEAR.items():
            self.assertEqual(new_year(year)[0], date(year, month, day), year)

    def test_the_two_close_calls_are_known(self):
        # Minutes from midnight in Beijing. Everything else is further away.
        close = {}
        for year in CHINESE_NEW_YEAR:
            moon = new_year(year)[1]
            minutes = moon.hour * 60 + moon.minute
            if min(minutes, 1440 - minutes) < 15:
                close[year] = moon.strftime("%d %H:%M")
        self.assertEqual(close, {2027: "06 23:56", 2030: "03 00:07"})

    def test_supported_years_without_a_gap(self):
        self.assertEqual(sorted(CHINESE_NEW_YEAR), list(range(2026, 2061)))
        for year, (month, day) in CHINESE_NEW_YEAR.items():
            # Never before 21 January and never after 21 February.
            self.assertTrue(date(year, 1, 21) <= date(year, month, day) <= date(year, 2, 21), year)

    def test_animals(self):
        # As named in the table of the Hong Kong Observatory.
        named = {2026: "horse", 2027: "goat", 2028: "monkey", 2029: "rooster", 2030: "dog", 2031: "pig",
                 2032: "rat", 2033: "ox", 2034: "tiger", 2035: "rabbit", 2036: "dragon", 2037: "snake"}
        self.assertEqual({y: animal("chunjie", y) for y in named}, named)
        self.assertEqual(set(named.values()), set(ANIMALS))
        self.assertEqual((animal("christmas", 2027), animal("chunjie", 2061)), ("", ""))
